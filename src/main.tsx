import {createRoot} from 'react-dom/client';
import './theme.css';
const root=createRoot(document.getElementById('root')!);
void import('./App').then(({App})=>root.render(<App/>));
