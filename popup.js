


// Wait for DOM to be fully loaded from here is the orignal code

document.addEventListener('DOMContentLoaded', () => {
  console.log('Popup DOM loaded');
  
  // --- Handle troll preview image errors ---
  const trollPreview = document.getElementById('troll-preview');
  if (trollPreview) {
    trollPreview.onerror = function() {
      console.log('Troll image failed to load, using fallback');
      this.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"%3E%3Ccircle cx="30" cy="30" r="28" fill="%23f0c040"/%3E%3Ctext x="50%25" y="55%25" dominant-baseline="middle" text-anchor="middle" font-size="28"%3E%F0%9F%98%82%3C/text%3E%3C/svg%3E';
    };
  }
  
  // --- Deploy button functionality ---
  const deployBtn = document.getElementById('deploy-btn');
  const statusEl = document.getElementById('status-bar');
  
  console.log('Deploy button found:', deployBtn);
  console.log('Status element found:', statusEl);
  
  if (deployBtn) {
    deployBtn.addEventListener('click', async () => {
      console.log('Deploy button clicked!');
      
      // Update UI immediately
      if (statusEl) {
        statusEl.textContent = ' DEPLOYING CHAOS... ';
        statusEl.style.display = 'block';
        statusEl.classList.add('live');
      }
      
      try {
        // Get current active tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        console.log('Current tab:', tab);
        
        if (!tab || !tab.id) {
          console.error('No active tab found');
          if (statusEl) {
            statusEl.textContent = '❌ NO ACTIVE TAB FOUND ❌';
            statusEl.style.color = '#ff4400';
          }
          return;
        }
        
        // Check if content script is already injected by trying to send a message
        let contentScriptInjected = false;
        try {
          const testResponse = await chrome.tabs.sendMessage(tab.id, { action: 'GET_STATUS' });
          console.log('Content script already injected:', testResponse);
          contentScriptInjected = true;
        } catch (e) {
          console.log('Content script not injected yet, injecting now...');
        }
        
        // Inject content script if not already present
        if (!contentScriptInjected) {
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              files: ['content.js']
            });
            console.log('Content script injected successfully');
            
            // Also inject CSS if you have it
            try {
              await chrome.scripting.insertCSS({
                target: { tabId: tab.id },
                files: ['styles.css']
              });
              console.log('CSS injected successfully');
            } catch (cssError) {
              console.log('CSS injection error (may not exist):', cssError);
            }
            
          } catch (e) {
            console.error('Script injection error:', e);
            if (statusEl) {
              statusEl.textContent = '⚠️ INJECTION FAILED: ' + e.message;
              statusEl.style.color = '#ff4400';
            }
            return;
          }
        }
        
        // Send the TOGGLE_TOOLBAR message (this is what content.js expects)
        try {
          console.log('Sending TOGGLE_TOOLBAR message...');
          const response = await chrome.tabs.sendMessage(tab.id, { action: 'TOGGLE_TOOLBAR' });
          console.log('Message response:', response);
          
          if (response && response.visible !== undefined) {
            if (statusEl) {
              if (response.visible) {
                statusEl.textContent = ' CHAOS DEPLOYED! ';
                statusEl.style.color = '#fff';
              } else {
                statusEl.textContent = ' TOOLBAR HIDDEN ';
              }
              statusEl.classList.add('live');
            }
            if (deployBtn) deployBtn.classList.add('deployed');
          }
          
          
        } catch (e) {
          console.error('Message sending error:', e);
          if (statusEl) {
            statusEl.textContent = '⚠️ PAGE RESISTED. RELOAD & TRY. ';
            statusEl.style.color = '#ff4400';
            statusEl.classList.remove('live');
          }
        }
        
      } catch (error) {
        console.error('Unexpected error:', error);
        if (statusEl) {
          statusEl.textContent = ' ERROR: ' + error.message;
          statusEl.style.color = '#ff4400';
        }
      }
    });
  } else {
    console.error('Deploy button not found in DOM!');
  }
  
  // --- Troll image upload functionality ---
  const uploadBtn = document.getElementById('troll-upload-btn');
  const fileInput = document.getElementById('troll-file-input');
  
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => {
      fileInput.click();
    });
    
    fileInput.addEventListener('change', (event) => {
      const file = event.target.files[0];
      if (file && trollPreview) {
        const reader = new FileReader();
        reader.onload = function(e) {
          const imageDataUrl = e.target.result;
          trollPreview.src = imageDataUrl;
          
          // Save to chrome storage with the correct key
          chrome.storage.local.set({ customTrollFace: imageDataUrl }, () => {
            console.log('Troll face saved to storage');
            
            // Also notify the content script to update the cursor
            updateContentScriptTrollFace(imageDataUrl);
          });
        };
        reader.readAsDataURL(file);
      }
    });
  
    chrome.storage.local.get(['customTrollFace'], (result) => {
      if (result.customTrollFace && trollPreview) {
        trollPreview.src = result.customTrollFace;
        console.log('Loaded saved troll face');
      }
    });
  }
  
  // Function to update content script with new troll face
  async function updateContentScriptTrollFace(imageDataUrl) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && tab.id) {
        await chrome.tabs.sendMessage(tab.id, { 
          action: 'UPDATE_TROLL_FACE', 
          dataUrl: imageDataUrl 
        });
        console.log('Updated troll face in content script');
      }
    } catch (e) {
      console.log('Could not update content script (page may not have content script loaded)');
    }
  }
  
  // --- Create confetti animation ---
  const confettiWrap = document.getElementById('confetti-wrap');
  if (confettiWrap) {
    for (let i = 0; i < 50; i++) {
      const confetti = document.createElement('div');
      confetti.className = 'confetti-piece';
      confetti.style.left = Math.random() * 100 + '%';
      confetti.style.animationDuration = Math.random() * 3 + 2 + 's';
      confetti.style.animationDelay = Math.random() * 5 + 's';
      confetti.style.backgroundColor = `hsl(${Math.random() * 360}, 100%, 50%)`;
      confettiWrap.appendChild(confetti);
    }
  }
});