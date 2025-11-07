// Configuration
const BACKEND_URL = 'https://n8n-rbzn.onrender.com/webhook-test/find_variable'; // Replace with your backend URL

// Elements
const chatWindow = document.getElementById('chatWindow');
const chatToggleBtn = document.getElementById('chatToggleBtn');
const closeBtn = document.getElementById('closeBtn');
const messagesArea = document.getElementById('messagesArea');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const emptyState = document.getElementById('emptyState');
const hintBubble = document.getElementById('hintBubble');
const chatIcon = document.getElementById('chatIcon');
const closeIcon = document.getElementById('closeIcon');
const sendIcon = document.getElementById('sendIcon');
const spinnerIcon = document.getElementById('spinnerIcon');

// State
let isOpen = false;
let isLoading = false;
let messages = [];

// Load messages from session storage
function loadMessages() {
    const saved = sessionStorage.getItem('chatMessages');
    if (saved) {
        messages = JSON.parse(saved);
        renderMessages();
    }
}

// Save messages to session storage
function saveMessages() {
    sessionStorage.setItem('chatMessages', JSON.stringify(messages));
}

// Toggle chat window
function toggleChat() {
    isOpen = !isOpen;
    chatWindow.classList.toggle('open', isOpen);
    hintBubble.classList.toggle('hidden', isOpen);

    if (isOpen) {
        chatIcon.style.display = 'none';
        closeIcon.style.display = 'block';
        setTimeout(() => messageInput.focus(), 300);
    } else {
        chatIcon.style.display = 'block';
        closeIcon.style.display = 'none';
    }
}

// Format time
function formatTime(date) {
    return new Date(date).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Create message element
function createMessageElement(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${message.sender}`;

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';

    const text = document.createElement('div');
    text.className = 'message-text';
    text.textContent = message.text;

    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = formatTime(message.timestamp);

    bubble.appendChild(text);
    bubble.appendChild(time);
    messageDiv.appendChild(bubble);

    return messageDiv;
}

// Show typing indicator
function showTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator';
    typingDiv.id = 'typingIndicator';

    typingDiv.innerHTML = `
        <div class="typing-bubble">
            <div class="typing-dots">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
            <span class="typing-text">Typing...</span>
        </div>
    `;

    messagesArea.appendChild(typingDiv);
    scrollToBottom();
}

// Remove typing indicator
function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

// Render all messages
function renderMessages() {
    // Clear messages area except empty state
    while (messagesArea.firstChild) {
        messagesArea.removeChild(messagesArea.firstChild);
    }

    if (messages.length === 0) {
        emptyState.style.display = 'flex';
        messagesArea.appendChild(emptyState);
    } else {
        emptyState.style.display = 'none';
        messages.forEach(message => {
            const messageEl = createMessageElement(message);
            messagesArea.appendChild(messageEl);
        });
        scrollToBottom();
    }
}

// Scroll to bottom
function scrollToBottom() {
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

// Send message
async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text || isLoading) return;

    // Create user message
    const userMessage = {
        id: Date.now().toString(),
        text: text,
        sender: 'user',
        timestamp: new Date().toISOString()
    };

    messages.push(userMessage);
    saveMessages();
    renderMessages();

    messageInput.value = '';
    isLoading = true;
    updateLoadingState();
    showTypingIndicator();

    try {
        const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: text })
        });

        const data = await response.json();
        console.log('data : ', data, data[0].reason, data[0].variable)
        const botMessage = {
            id: (Date.now() + 1).toString(),
            text: data[0]
                ? `Reason: ${data[0].reason}\nVariable: ${data[0].variable}\nChange the value of this variable.`
                : 'I received your message!',
            sender: 'bot',
            timestamp: new Date().toISOString()
        };

        messages.push(botMessage);
        saveMessages();
    } catch (error) {
        console.error('Error sending message:', error);

        const errorMessage = {
            id: (Date.now() + 1).toString(),
            text: 'Sorry, I couldn\'t connect to the server. Please try again.',
            sender: 'bot',
            timestamp: new Date().toISOString()
        };

        messages.push(errorMessage);
        saveMessages();
    } finally {
        isLoading = false;
        removeTypingIndicator();
        updateLoadingState();
        renderMessages();
    }
}

// Update loading state
function updateLoadingState() {
    messageInput.disabled = isLoading;
    sendBtn.disabled = isLoading || !messageInput.value.trim();

    if (isLoading) {
        sendIcon.style.display = 'none';
        spinnerIcon.style.display = 'block';
    } else {
        sendIcon.style.display = 'block';
        spinnerIcon.style.display = 'none';
    }
}

// Event listeners
chatToggleBtn.addEventListener('click', toggleChat);
closeBtn.addEventListener('click', toggleChat);
sendBtn.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

messageInput.addEventListener('input', () => {
    sendBtn.disabled = !messageInput.value.trim() || isLoading;
});

// Initialize
loadMessages();
updateLoadingState();
