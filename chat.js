/**
 * Aryan Mishra - Personal Portfolio AI Chatbot
 * Client-side Controller & UI Interaction Handler
 * Connects securely to backend /api/chat with streaming SSE support.
 */

(function () {
    'use strict';

    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initChat);
    } else {
        initChat();
    }

    function initChat() {
        // DOM Elements
        const chatRoot = document.getElementById('ai-chat-root');
        if (!chatRoot) return;

        const launcher = document.getElementById('chat-launcher');
        const teaser = document.getElementById('chat-teaser');
        const teaserClose = document.getElementById('teaser-close');
        const chatWindow = document.getElementById('chat-window');
        const chatCloseBtn = document.getElementById('chat-close-btn');
        const chatClearBtn = document.getElementById('chat-clear-btn');
        const messagesContainer = document.getElementById('chat-messages');
        const starterChipsContainer = document.getElementById('starter-chips');
        const typingIndicator = document.getElementById('chat-typing');
        const chatForm = document.getElementById('chat-form');
        const chatInput = document.getElementById('chat-input');
        const chatSendBtn = document.getElementById('chat-send-btn');
        const charCounter = document.getElementById('char-counter');

        // State
        let isOpen = false;
        let isGenerating = false;
        // In-memory conversation history (cleared on page reload)
        let conversation = [];

        // Scrape live contact details from page DOM to pass dynamically
        function getDynamicContacts() {
            const mailAnchor = document.querySelector('a[href^="mailto:"]');
            const email = mailAnchor ? mailAnchor.getAttribute('href').replace('mailto:', '').split('?')[0].trim() : 'aryanmishraofficial551@gmail.com';

            const linkedinAnchor = document.querySelector('a[href*="linkedin.com"]');
            const linkedin = linkedinAnchor ? linkedinAnchor.href : 'https://www.linkedin.com/in/aryanmishra-dev/';

            const githubAnchor = document.querySelector('a[href*="github.com"]');
            const github = githubAnchor ? githubAnchor.href : 'https://github.com/aryan-mishra219';

            const instaAnchor = document.querySelector('a[href*="instagram.com"]');
            const instagram = instaAnchor ? instaAnchor.href : 'https://www.instagram.com/fixitwitharyan/';

            const phoneAnchor = document.querySelector('a[href^="tel:"]');
            const phone = phoneAnchor ? phoneAnchor.getAttribute('href').replace('tel:', '').trim() : '+91 7011873251';

            const waAnchor = document.querySelector('a[href*="wa.me"]');
            const whatsapp = waAnchor ? waAnchor.href : 'https://wa.me/917011873251';

            const resumeAnchor = document.querySelector('a[href*="drive.google.com"], a[href*="resume"]');
            const resume = resumeAnchor ? resumeAnchor.href : 'https://drive.google.com/file/d/1SiIjG0nGffKnrjI7UFUsKd_NWsdMMsCb/view?usp=drive_link';

            return { email, linkedin, github, instagram, phone, whatsapp, resume };
        }

        // Lightweight safe markdown renderer
        function renderMarkdown(rawText) {
            if (!rawText) return '';

            // 1. Escape HTML
            let escaped = rawText
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');

            // 2. Code blocks (```code```)
            escaped = escaped.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

            // 3. Inline code (`code`)
            escaped = escaped.replace(/`([^`]+)`/g, '<code>$1</code>');

            // 4. Bold (**text**)
            escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

            // 5. Italic (*text*)
            escaped = escaped.replace(/\*([^*]+)\*/g, '<em>$1</em>');

            // 6. Markdown links [text](url) -> safe target=_blank
            escaped = escaped.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1 ↗</a>');

            // 7. Bullet lists and line breaks
            const lines = escaped.split('\n');
            const processedLines = [];
            let inList = false;

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
                const numMatch = line.match(/^(\d+)\.\s+(.*)$/);

                if (bulletMatch) {
                    if (!inList) {
                        processedLines.push('<ul>');
                        inList = true;
                    }
                    processedLines.push(`<li>${bulletMatch[1]}</li>`);
                } else if (numMatch) {
                    if (!inList) {
                        processedLines.push('<ol>');
                        inList = true;
                    }
                    processedLines.push(`<li>${numMatch[2]}</li>`);
                } else {
                    if (inList) {
                        processedLines.push('</ul>');
                        inList = false;
                    }
                    if (line.length > 0) {
                        processedLines.push(`<p>${line}</p>`);
                    }
                }
            }
            if (inList) {
                processedLines.push('</ul>');
            }

            return processedLines.join('');
        }

        // Toggle widget visibility
        function openChat() {
            if (isOpen) return;
            isOpen = true;
            chatRoot.classList.add('is-open');
            chatWindow.classList.add('is-open');
            launcher.classList.add('is-active');
            launcher.setAttribute('aria-expanded', 'true');
            chatWindow.setAttribute('aria-hidden', 'false');

            // Dismiss teaser permanently for this visit
            dismissTeaser();

            // Focus input after transition
            setTimeout(() => {
                chatInput.focus();
                scrollToBottom();
            }, 150);
        }

        function closeChat() {
            if (!isOpen) return;
            isOpen = false;
            chatRoot.classList.remove('is-open');
            chatWindow.classList.remove('is-open');
            launcher.classList.remove('is-active');
            launcher.setAttribute('aria-expanded', 'false');
            chatWindow.setAttribute('aria-hidden', 'true');
            launcher.focus();
        }

        function toggleChat() {
            if (isOpen) {
                closeChat();
            } else {
                openChat();
            }
        }

        function dismissTeaser() {
            if (teaser) {
                teaser.style.display = 'none';
            }
        }

        // Scroll messages container to bottom
        function scrollToBottom(smooth = true) {
            if (!messagesContainer) return;
            messagesContainer.scrollTo({
                top: messagesContainer.scrollHeight,
                behavior: smooth ? 'smooth' : 'auto'
            });
        }

        // Reset chat history & UI
        function clearConversation() {
            if (isGenerating) return;
            conversation = [];
            messagesContainer.innerHTML = `
                <div class="chat-msg chat-msg-bot">
                    <div class="msg-avatar">AM</div>
                    <div class="msg-bubble">
                        <p>Hi! I'm Aryan's AI assistant. Ask me anything about his projects, skills, experience, or availability.</p>
                    </div>
                </div>
                <div class="chat-starter-chips" id="starter-chips">
                    <span class="chips-label">Suggested Questions:</span>
                    <button class="starter-chip" data-question="What projects has Aryan built?">What projects has Aryan built?</button>
                    <button class="starter-chip" data-question="What are his strongest skills?">What are his strongest skills?</button>
                    <button class="starter-chip" data-question="Is he available to join immediately?">Is he available to join immediately?</button>
                    <button class="starter-chip" data-question="Tell me about his achievements">Tell me about his achievements</button>
                    <button class="starter-chip" data-question="What is FixItWithAryan?">What is FixItWithAryan?</button>
                    <button class="starter-chip" data-question="How can I contact him?">How can I contact him?</button>
                </div>
            `;
            attachChipListeners();
            chatInput.value = '';
            updateInputState();
            chatInput.focus();
        }

        // Append message to DOM
        function appendUserMessage(text) {
            const msgEl = document.createElement('div');
            msgEl.className = 'chat-msg chat-msg-user';
            msgEl.innerHTML = `
                <div class="msg-bubble">
                    <p>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
                </div>
            `;
            messagesContainer.appendChild(msgEl);
            scrollToBottom();
            return msgEl;
        }

        function appendBotMessageContainer() {
            const msgEl = document.createElement('div');
            msgEl.className = 'chat-msg chat-msg-bot';
            msgEl.innerHTML = `
                <div class="msg-avatar">AM</div>
                <div class="msg-bubble bot-response-bubble"></div>
            `;
            messagesContainer.appendChild(msgEl);
            scrollToBottom();
            return msgEl.querySelector('.bot-response-bubble');
        }

        function setTyping(show) {
            if (!typingIndicator) return;
            if (show) {
                typingIndicator.classList.remove('hidden');
                typingIndicator.setAttribute('aria-hidden', 'false');
                // Move indicator to bottom of messages container
                messagesContainer.appendChild(typingIndicator);
                scrollToBottom();
            } else {
                typingIndicator.classList.add('hidden');
                typingIndicator.setAttribute('aria-hidden', 'true');
            }
        }

        // Input textarea auto-sizing & button state
        function updateInputState() {
            const val = chatInput.value;
            const len = val.length;

            if (charCounter) {
                charCounter.textContent = `${len}/400`;
                if (len >= 380) {
                    charCounter.style.color = '#ff6b6b';
                } else {
                    charCounter.style.color = '';
                }
            }

            chatSendBtn.disabled = !val.trim() || isGenerating;

            // Auto resize height up to 110px
            chatInput.style.height = 'auto';
            const newHeight = Math.min(chatInput.scrollHeight, 110);
            chatInput.style.height = `${newHeight}px`;
        }

        // Send a question
        async function sendMessage(questionText) {
            const text = (questionText || chatInput.value || '').trim();
            if (!text || isGenerating) return;

            if (text.length > 400) {
                alert('Please shorten your message to under 400 characters.');
                return;
            }

            // Hide starter chips container once conversation has started
            const activeChips = document.getElementById('starter-chips');
            if (activeChips) {
                activeChips.style.display = 'none';
            }

            // Render User Message
            appendUserMessage(text);
            conversation.push({ role: 'user', content: text });

            // Clear input
            chatInput.value = '';
            updateInputState();

            // Set generation state
            isGenerating = true;
            chatSendBtn.disabled = true;
            chatInput.disabled = true;
            setTyping(true);

            // Container for streaming text
            let botBubble = null;
            let accumulatedText = '';

            try {
                const dynamicContacts = getDynamicContacts();

                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        messages: conversation,
                        dynamicContacts: dynamicContacts,
                        stream: true
                    })
                });

                if (!response.ok) {
                    let errorData;
                    try {
                        errorData = await response.json();
                    } catch (e) {
                        errorData = { error: 'Network response was not ok' };
                    }

                    setTyping(false);
                    botBubble = appendBotMessageContainer();

                    if (response.status === 503) {
                        botBubble.innerHTML = `
                            <p><strong>Setup Note:</strong> The AI chatbot is connected, but <code>GROQ_API_KEY</code> has not been configured in your environment variables yet.</p>
                            <p>To ask questions right now, please reach Aryan directly at <a href="mailto:${dynamicContacts.email}">${dynamicContacts.email}</a>.</p>
                        `;
                    } else if (response.status === 429) {
                        botBubble.innerHTML = `<p>${errorData.error || 'Rate limit reached. Please wait a moment or email Aryan directly.'}</p>`;
                    } else {
                        botBubble.innerHTML = `
                            <p>${errorData.error || "I'm having a brief connection issue. You can reach Aryan directly at " + dynamicContacts.email + "."}</p>
                        `;
                    }
                    scrollToBottom();
                    return;
                }

                const contentType = response.headers.get('content-type') || '';

                if (contentType.includes('text/event-stream') && response.body) {
                    // Create bot bubble right before first chunk stream
                    const reader = response.body.getReader();
                    const decoder = new TextDecoder('utf-8');
                    let buffer = '';

                    while (true) {
                        const { done, value } = await reader.read();
                        if (done) break;

                        buffer += decoder.decode(value, { stream: true });
                        const lines = buffer.split('\n');
                        buffer = lines.pop() || ''; // Keep partial line in buffer

                        for (const line of lines) {
                            const trimmed = line.trim();
                            if (!trimmed || trimmed.startsWith(':')) continue;

                            if (trimmed === 'data: [DONE]') {
                                break;
                            }

                            if (trimmed.startsWith('data: ')) {
                                const dataStr = trimmed.slice(6).trim();
                                if (dataStr === '[DONE]') break;

                                try {
                                    const parsed = JSON.parse(dataStr);
                                    const delta = parsed.choices?.[0]?.delta?.content || '';
                                    if (delta) {
                                        if (!botBubble) {
                                            setTyping(false);
                                            botBubble = appendBotMessageContainer();
                                        }
                                        accumulatedText += delta;
                                        botBubble.innerHTML = renderMarkdown(accumulatedText);
                                        scrollToBottom();
                                    }
                                } catch (parseErr) {
                                    // Non-JSON SSE line or keepalive, ignore
                                }
                            }
                        }
                    }

                    // Process any remaining buffer
                    if (buffer.trim().startsWith('data: ')) {
                        const dataStr = buffer.trim().slice(6).trim();
                        if (dataStr !== '[DONE]') {
                            try {
                                const parsed = JSON.parse(dataStr);
                                const delta = parsed.choices?.[0]?.delta?.content || '';
                                if (delta) {
                                    if (!botBubble) {
                                        setTyping(false);
                                        botBubble = appendBotMessageContainer();
                                    }
                                    accumulatedText += delta;
                                    botBubble.innerHTML = renderMarkdown(accumulatedText);
                                }
                            } catch (e) {}
                        }
                    }
                } else {
                    // Fallback to standard JSON response
                    const data = await response.json();
                    accumulatedText = data.reply || "I didn't receive a response. Please email Aryan directly.";
                    setTyping(false);
                    botBubble = appendBotMessageContainer();
                    botBubble.innerHTML = renderMarkdown(accumulatedText);
                }

                if (!botBubble && accumulatedText) {
                    setTyping(false);
                    botBubble = appendBotMessageContainer();
                    botBubble.innerHTML = renderMarkdown(accumulatedText);
                }

                if (accumulatedText) {
                    conversation.push({ role: 'assistant', content: accumulatedText });
                }
            } catch (err) {
                console.error('Chatbot error:', err);
                setTyping(false);
                if (!botBubble) {
                    botBubble = appendBotMessageContainer();
                }
                const dynamicContacts = getDynamicContacts();
                botBubble.innerHTML = `
                    <p>I'm sorry, I couldn't reach the server right now. Feel free to connect with Aryan directly at <a href="mailto:${dynamicContacts.email}">${dynamicContacts.email}</a> or via <a href="${dynamicContacts.linkedin}" target="_blank" rel="noopener">LinkedIn ↗</a>.</p>
                `;
            } finally {
                setTyping(false);
                isGenerating = false;
                chatInput.disabled = false;
                updateInputState();
                chatInput.focus();
                scrollToBottom();
            }
        }

        // Attach Starter Chips Listeners
        function attachChipListeners() {
            const chips = document.querySelectorAll('.starter-chip');
            chips.forEach(chip => {
                chip.onclick = function (e) {
                    e.preventDefault();
                    const question = this.getAttribute('data-question') || this.textContent.trim();
                    sendMessage(question);
                };
            });
        }

        // Event Listeners Setup
        launcher.addEventListener('click', toggleChat);

        if (chatCloseBtn) {
            chatCloseBtn.addEventListener('click', closeChat);
        }

        if (chatClearBtn) {
            chatClearBtn.addEventListener('click', clearConversation);
        }

        if (teaser) {
            teaser.addEventListener('click', (e) => {
                if (e.target !== teaserClose) {
                    openChat();
                }
            });
        }

        if (teaserClose) {
            teaserClose.addEventListener('click', (e) => {
                e.stopPropagation();
                dismissTeaser();
            });
        }

        // Form submission
        chatForm.addEventListener('submit', (e) => {
            e.preventDefault();
            sendMessage();
        });

        // Input textarea handlers
        chatInput.addEventListener('input', updateInputState);

        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });

        // Global Esc key to close
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isOpen) {
                closeChat();
            }
        });

        // Auto-show teaser after 4 seconds if chat hasn't been opened
        setTimeout(() => {
            if (!isOpen && teaser && teaser.style.display !== 'none') {
                teaser.style.opacity = '1';
                teaser.style.transform = 'translateY(0)';
            }
        }, 4000);

        // Initial setup
        attachChipListeners();
        updateInputState();
    }
})();
