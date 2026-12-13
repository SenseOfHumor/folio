import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'./tests',timeout:180000,workers:1,use:{baseURL:'http://localhost:3210',headless:true},reporter:'list',webServer:{command:'npm run dev',url:'http://localhost:3210',reuseExistingServer:true}});
