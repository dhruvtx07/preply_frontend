import client from './index';

export const usageApi = {
  summary: () => client.get('/usage'),
};

export default usageApi;
