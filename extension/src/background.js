// src/background.js
import { db } from './firebase.js';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore/lite';

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!sender.tab?.url) return false;

  // Get the URL and encode it securely to match your database ID
  const currentUrl = sender.tab.url.split('?')[0]; 
  const safeDocId = encodeURIComponent(currentUrl);
  const pageRef = doc(db, 'pages', safeDocId);

  // ACTION: AUTO-SAVE
  if (request.action === 'auto_save') {
    const { strokes = [], notes = [], highlights = [] } = request.data || {};
    const isEmpty = strokes.length === 0 && notes.length === 0 && highlights.length === 0;

    if (isEmpty) {
      deleteDoc(pageRef)
        .then(() => {
          console.log('WebScribe: Deleted empty page doc for', currentUrl);
          sendResponse({ status: 'deleted' });
        })
        .catch((err) => {
          console.error('WebScribe Delete Error:', err);
          sendResponse({ status: 'error', error: err.message });
        });
      return true;
    }

    setDoc(pageRef, request.data, { merge: true })
      .then(() => {
        console.log('WebScribe: Saved data for', currentUrl);
        sendResponse({ status: 'success' });
      })
      .catch((err) => {
        console.error('WebScribe Save Error:', err);
        sendResponse({ status: 'error', error: err.message });
      });
    return true; 
  }

  // ACTION: AUTO-LOAD
  if (request.action === 'auto_load') {
    getDoc(pageRef)
      .then((docSnap) => {
        if (docSnap.exists()) {
          console.log('WebScribe: Found saved data!');
          sendResponse({ status: 'success', data: docSnap.data() });
        } else {
          console.log('WebScribe: No saved data for this page.');
          sendResponse({ status: 'empty' });
        }
      })
      .catch((err) => {
        console.error('WebScribe Load Error:', err);
        sendResponse({ status: 'error', error: err.message });
      });
    return true; 
  }
});