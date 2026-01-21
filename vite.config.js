import {resolve} from 'path'
import {defineConfig} from 'vite'
export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                index: resolve(__dirname, 'index.html'),
                analyze: resolve(__dirname, 'analyze.html'),
                image: resolve(__dirname, 'image.html'),
                survey: resolve(__dirname, 'survey.html'),
        
            },
        },
    },  
})
