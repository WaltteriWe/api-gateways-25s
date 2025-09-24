import 'dotenv/config';
import express, {Request, Response} from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import {createProxyMiddleware} from 'http-proxy-middleware';
import {ClientRequest} from 'http';

import {notFound, errorHandler} from './middlewares';
import api from './api';
import {MessageResponse} from './types/Messages';

const app = express();

app.use(cors());
app.use(helmet());
app.use(morgan('combined'));
app.disable('x-powered-by');

app.get<{}, MessageResponse>('/', (_req: Request, res: Response) => {
  res.json({
    message: 'API location: api/v1',
  });
});

app.use('/api/v1', api);

// Proxy services - must be before notFound middleware
const services = [
  {
    route: '/api1',
    target: 'https://dog-facts-api.herokuapp.com/api/v1/resources/dogs/all',
  },
  {
    route: '/api2',
    target: 'https://api.coindesk.com/v1/bpi/currentprice.json',
  },
  {
    route: '/api3',
    target: 'https://www.boredapi.com/api/activity',
    // Add additional proxy options for this service
    on: {
      proxyReq: (proxyReq: ClientRequest) => {
        // Append apikey query parameter to the target URL
        proxyReq.path += '&appid=your_api_key';
      },
    },
  },
];
services.forEach(({route, target, on}) => {
  const proxyOptions = {
    on,
    target,
    changeOrigin: true,
    pathRewrite: {
      [`^${route}`]: '',
    },
    secure: process.env.NODE_ENV === 'production', // Enable SSL verification in production
  };

  console.log(proxyOptions);
  app.use(route, createProxyMiddleware(proxyOptions));
});

app.use(notFound);
app.use(errorHandler);

export default app;
