// Keeps the Socket.IO instance and the list of online users in one place,
// so controllers can send real-time events.
let io = null;
const onlineUsers = new Map(); // userId -> number of open connections

export const setIO = (ioInstance) => {
  io = ioInstance;
};

export const getIO = () => io;

export const addOnlineUser = (userId) => {
  onlineUsers.set(userId, (onlineUsers.get(userId) || 0) + 1);
};

export const removeOnlineUser = (userId) => {
  const count = (onlineUsers.get(userId) || 1) - 1;
  if (count <= 0) onlineUsers.delete(userId);
  else onlineUsers.set(userId, count);
};

export const getOnlineUserIds = () => Array.from(onlineUsers.keys());

// Send an event to one user (each user joins a private room named by their id)
export const emitToUser = (userId, event, data) => {
  if (io) io.to(String(userId)).emit(event, data);
};

// Send an event to everyone connected
export const emitToAll = (event, data) => {
  if (io) io.emit(event, data);
};
