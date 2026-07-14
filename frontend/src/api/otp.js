import axiosInstance from './axios';

export const sendOtp = (data) => {
  return axiosInstance.post('/otp/send', data);
};

export const verifyOtp = (data) => {
  return axiosInstance.post('/otp/verify', data);
};