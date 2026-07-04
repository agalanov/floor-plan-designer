import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './components/App';
import reportWebVitals from './reportWebVitals';

import { createStore, applyMiddleware, compose, Store } from 'redux';
import { Provider } from 'react-redux';
import { thunk } from 'redux-thunk';

import reducers from './reducers/Reducer'; // Change the extension to .ts if necessary

// Define the state type if needed
// interface AppState {
//   // define your state shape here
// }

// Create the Redux store
const middlewares = compose(
  applyMiddleware(thunk),
  (window as any).__REDUX_DEVTOOLS_EXTENSION__ ? (window as any).__REDUX_DEVTOOLS_EXTENSION__() : (f: any) => f
);

// Use type assertion for the store
const store: Store = createStore(reducers, undefined, middlewares);


const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <Provider store={store}>
    <React.StrictMode>
      <App />
    </React.StrictMode>
  </Provider>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

/*************************************************************************
 ****************************** DEBUG ************************************
 *************************************************************************/
 const Metior: any = (window as any).Metior || {};
 // react-addons-perf несовместим с React 18, отключено
 // Metior.ReactPerf = require('react-addons-perf');
 Metior.store = store;
 Metior.dispatch = store.dispatch;
 Metior.getState = () => store.getState(); // Change this if you're using Immutable.js
 Metior.actions = {
   projectActions: require('./actions/ProjectActions'),
   viewer2d: require('./actions/Viewer2dActions')
 };
 
 console.group("Metior");
 console.info("Metior is ready");
 console.info("console.log(Metior)");
 console.log(Metior);
 console.groupEnd();
