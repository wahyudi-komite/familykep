import 'dotenv/config';
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { buildDatabaseOptions } from './database.config.js';

const AppDataSource = new DataSource(buildDatabaseOptions(process.env));

export default AppDataSource;
