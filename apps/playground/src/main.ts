import {createApp} from 'vue';
import App from './App.vue';
// Side effect first: registers the site webfonts unless this document is the
// storybook surface (see siteFonts.ts).
import './website/siteFonts';

createApp(App).mount('#app');
