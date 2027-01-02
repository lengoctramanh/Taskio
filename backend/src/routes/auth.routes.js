const express = require("express");

const {
  register,
  login,
  me,
} = require("../controllers/auth.controller");
const { randomBytes, createHash } = require("node:crypto");

const authMiddleware = require("../middleware/auth.middleware");
const cookieParser = require("cookie-parser");
const { OAuth2Client } = require("google-auth-library");
const prisma = require("../config/prisma");
const jwt = require("jsonwebtoken");

const router = express.Router();
const pendingLogins = new Map();
const loginCodeLifetime = 60_000;
const loginCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.GOOGLE_REDIRECT_URI?.startsWith("https://") ?? false,
  path: "/api/auth/oauth/complete",
};
async function finishOAuthLogin(res, { provider, providerUserId, name, avatar, getEmail }) {
  const identity = { provider, providerUserId };
  const findAccount = () =>
    prisma.oAuthAccount.findUnique({
      where: { provider_providerUserId: identity },
      include: { user: true },
    });

  let user = (await findAccount())?.user;

  if (!user) {
    const email = await getEmail();

    if (!email) {
      return res.status(400).json({ message: "Cần email đã xác minh để tạo tài khoản." });
    }

    try {
      user = await prisma.user.create({
        data: {
          email,
          name: name || email,
          avatar: avatar || null,
          oauthAccounts: { create: identity },
        },
      });
    } catch (error) {
      if (error.code !== "P2002") throw error;

      user = (await findAccount())?.user;

      if (!user) {
        return res.status(409).json({
          message: "Email đã có tài khoản Taskio. Hãy đăng nhập bằng cách cũ.",
        });
      }
    }
  }

  if (user.status === "blocked") {
    return res.status(403).json({ message: "Tài khoản đã bị khóa." });
  }

  const loginCode = randomBytes(32).toString("base64url");
  pendingLogins.set(loginCode, user.id);
  setTimeout(() => pendingLogins.delete(loginCode), loginCodeLifetime).unref();

  res.cookie("taskio_oauth_login", loginCode, {
    ...loginCookieOptions,
    maxAge: loginCodeLifetime,
  });

  return res.redirect(`${process.env.FRONTEND_URL}/auth/callback`);
}
router.post("/register", register);

router.post("/login", login);

router.get("/me", authMiddleware, me);

router.get("/google/start", (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !redirectUri || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(500).json({ message: "Thiếu cấu hình Google OAuth" });
  }

  const state = randomBytes(32).toString("base64url");
  const nonce = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  res.cookie("taskio_google_oauth", { state, nonce, verifier }, {
    httpOnly: true,
    sameSite: "lax",
    secure: redirectUri.startsWith("https://"),
    maxAge: 10 * 60 * 1000,
    path: "/api/auth/google",
  });

  return res.redirect(url.toString());
});

router.get("/google/callback", cookieParser(), async (req, res) => {
  res.set("Cache-Control", "no-store");

  const pending = req.cookies.taskio_google_oauth;
  const { state, code, error } = req.query;

  if (
    typeof state !== "string" ||
    state !== pending?.state ||
    typeof pending.nonce !== "string" ||
    typeof pending.verifier !== "string"
  ) {
    return res.status(400).json({
      message: "Phiên đăng nhập Google không hợp lệ. Hãy mở lại /google/start.",
    });
  }

  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  res.clearCookie("taskio_google_oauth", {
    httpOnly: true,
    sameSite: "lax",
    secure: redirectUri.startsWith("https://"),
    path: "/api/auth/google",
  });

  if (error || typeof code !== "string" || !code) {
    return res.status(400).json({ message: "Đăng nhập Google đã bị hủy hoặc thiếu mã." });
  }

  const google = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    redirectUri,
  );

  let profile;

  try {
    const { tokens } = await google.getToken({
      code,
      codeVerifier: pending.verifier,
    });

    const ticket = await google.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    profile = ticket.getPayload();
  } catch {
    return res.status(400).json({
      message: "Không xác thực được kết quả từ Google. Hãy thử đăng nhập lại.",
    });
  }

  if (!profile?.sub || profile.nonce !== pending.nonce) {
    return res.status(400).json({ message: "Danh tính Google không hợp lệ." });
  }

 return finishOAuthLogin(res, {
  provider: "google",
  providerUserId: profile.sub,
  name: profile.name,
  avatar: profile.picture,
  getEmail: () => (profile.email_verified === true ? profile.email : null),
});
});

router.post("/oauth/complete", cookieParser(), async (req, res) => {
  res.set("Cache-Control", "no-store");

  if (req.get("Origin") !== process.env.FRONTEND_URL) {
    return res.status(403).json({ message: "Yêu cầu không hợp lệ." });
  }

  const loginCode = req.cookies.taskio_oauth_login;
  const userId = pendingLogins.get(loginCode);

  pendingLogins.delete(loginCode);
  res.clearCookie("taskio_oauth_login", loginCookieOptions);

  if (!userId) {
    return res.status(400).json({
      message: "Phiên đăng nhập Google đã hết hạn. Hãy thử lại.",
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, status: true },
  });

  if (!user || user.status === "blocked") {
    return res.status(403).json({ message: "Tài khoản không thể đăng nhập." });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );

  return res.json({ token, user: { id: user.id, role: user.role } });
});

function githubCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.GITHUB_REDIRECT_URI?.startsWith("https://") ?? false,
    path: "/api/auth/github",
  };
}

router.get("/github/start", (req, res) => {
  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, GITHUB_REDIRECT_URI } = process.env;

  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !GITHUB_REDIRECT_URI) {
    return res.status(500).json({ message: "Thiếu cấu hình GitHub OAuth." });
  }

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  const url = new URL("https://github.com/login/oauth/authorize");
  url.search = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: GITHUB_REDIRECT_URI,
    scope: "read:user user:email",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  res.cookie("taskio_github_oauth", { state, verifier }, {
    ...githubCookieOptions(),
    maxAge: 10 * 60 * 1000,
  });

  return res.redirect(url.toString());
});

router.get("/github/callback", cookieParser(), async (req, res) => {
  res.set("Cache-Control", "no-store");

  const pending = req.cookies.taskio_github_oauth;
  const { state, code, error } = req.query;

  if (
    typeof state !== "string" ||
    state !== pending?.state ||
    typeof pending.verifier !== "string"
  ) {
    return res.status(400).json({ message: "Phiên đăng nhập GitHub không hợp lệ." });
  }

  res.clearCookie("taskio_github_oauth", githubCookieOptions());

  if (error || typeof code !== "string" || !code) {
    return res.status(400).json({ message: "Đăng nhập GitHub đã bị hủy hoặc thiếu mã." });
  }

  let profile;
  let headers;

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        redirect_uri: process.env.GITHUB_REDIRECT_URI,
        code,
        code_verifier: pending.verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const token = await tokenResponse.json();
    if (!tokenResponse.ok || !token.access_token) {
      throw new Error("GitHub từ chối đổi mã.");
    }

    headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token.access_token}`,
      "User-Agent": "Taskio",
    };

    const profileResponse = await fetch("https://api.github.com/user", {
      headers,
      signal: AbortSignal.timeout(10_000),
    });

    if (!profileResponse.ok) throw new Error("Không lấy được hồ sơ GitHub.");

    profile = await profileResponse.json();

    if (!Number.isSafeInteger(profile.id) || profile.id <= 0) {
      throw new Error("GitHub ID không hợp lệ.");
    }
  } catch {
    return res.status(400).json({
      message: "Không xác thực được GitHub. Hãy thử đăng nhập lại.",
    });
  }

  return finishOAuthLogin(res, {
    provider: "github",
    providerUserId: String(profile.id),
    name: profile.name || profile.login,
    avatar: profile.avatar_url,
    getEmail: async () => {
      const response = await fetch("https://api.github.com/user/emails", {
        headers,
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) throw new Error("Không lấy được email GitHub.");
      const emails = await response.json();

      return emails.find((item) => item.primary && item.verified)?.email;
    },
  });
});
module.exports = router;