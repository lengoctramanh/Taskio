import axiosClient from './axiosClient'

export const getBoards = (options) => axiosClient.get('/api/boards', options)
export const getBoard = (id, options) =>
  axiosClient.get(`/api/boards/${id}`, options)

export const createBoard = (data) =>
  axiosClient.post('/api/boards', data)

export const updateBoard = (id, data) =>
  axiosClient.put(`/api/boards/${id}`, data)

export const deleteBoard = (id) =>
  axiosClient.delete(`/api/boards/${id}`)

export const createList = (data) =>
  axiosClient.post('/api/lists', data)

export const updateList = (id, data) =>
  axiosClient.put(`/api/lists/${id}`, data)

export const deleteList = (id) =>
  axiosClient.delete(`/api/lists/${id}`)

export const createCard = (data) =>
  axiosClient.post('/api/cards', data)

export const updateCard = (id, data) =>
  axiosClient.put(`/api/cards/${id}`, data)

export const moveCard = (id, data) =>
  axiosClient.put(`/api/cards/${id}/move`, data)

export const deleteCard = (id) =>
  axiosClient.delete(`/api/cards/${id}`)
