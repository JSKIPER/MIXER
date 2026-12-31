const token = localStorage.getItem("token");

const chatList = document.getElementById("chat-list")
const messageList = document.getElementById("message-list")
const chatArea = document.getElementById("chatArea");
const messageArea = document.querySelector(".message-area");
const navbarAvatar = document.getElementById("navbar-avatar");
const messageInput = document.getElementById("messageInput");
const submitBtn = document.getElementById("submitBtn");
const searchInput = document.getElementById("searchInput");
const fileInput = document.getElementById("fileInput");
const userPresence = document.getElementById("userPresence");


let chatsList = null;
let activeChat = null;
let activeChatUserId = null;
let temporaryUser = null;
let stompClient = null;
let searchErrorTimeout;
const currentUserId = Number(localStorage.getItem("userId"));


document.getElementById("reset").onclick = resetZoom;
const viewer = document.getElementById("viewer");
const fullImage = document.getElementById("fullImage");
const zoomLevel = document.getElementById("zoomLevel");

let presenceSubscription = null;
let presenceVersion = 0;

let scale = 1;
let x = 0;
let y = 0;
let drag = null;
let previousOverflow = "";
let opener = null;

submitBtn.addEventListener("click", () => {
    fileInput.click();
});

fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];

    if (!file) return;
    fileInput.value = "";

    console.log(file);
    sendImage(file);
});

messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
    }
});
searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        findUser();
    }
});

if (!token) {
    window.location.href = "index.html";
}

async function sendImage(file) {
    if (!file) return;
    if (!activeChat) return;

    const chatId = activeChat.chatId;

    const formData = new FormData();
    formData.append("file", file);

    try {
        const response = await fetch(`/api/messages/chat/${chatId}/image`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`
            },
            body: formData
        });

        if (!response.ok) {
            throw new Error(`Failed to send image: ${response.status}`);
        }

        const message = await response.json();

        console.log(message);

        if (activeChat?.chatId !== chatId) return;

        const imageItem = createImageItem(message);
        messageList.appendChild(imageItem);

        const img = imageItem.querySelector("img");

        img.addEventListener("load", () => {
            messageArea.scrollTop = messageArea.scrollHeight;
        });

    } catch (error) {
        console.error("Error sending image:", error);
    }
}

async function loadChats() {

    try {
        const response = await fetch("/api/chats", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("token");
            window.location.href = "index.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Could not load chats");
        }

        const chats = await response.json();
        chatsList = chats;

        console.log(chats);
        renderChats(chats);
        if(temporaryUser){
            for (let i = 0; i < chats.length; i++) {
                const chat = chats[i];
                if(chat.userId === temporaryUser.id){
                    openChat(chat)
                }
            }

        }

    } catch (error) {
        console.error(error);
    }
}

function renderChats(chats) {
    chatList.replaceChildren();

    chats.forEach(chat => {
        const chatItem = createChatItem(chat);
        chatList.appendChild(chatItem);
    });
}
function createChatItem(chat) {
    const chatItem = document.createElement("li");
    chatItem.classList.add("chat-item");
    chatItem.dataset.chatId = chat.chatId;

    const avatar = document.createElement("div");
    avatar.classList.add("avatar");
    avatar.classList.add(renderAvatar(chat.profilePhotoId));

    const avatarUsername = document.createElement("span");
    avatarUsername.classList.add("avatar-username");

    avatarUsername.textContent = chat.username.slice(0, 2).toUpperCase();

    const chatMeta = document.createElement("div");
    chatMeta.classList.add("chat-meta");

    const chatName = document.createElement("span");
    chatName.classList.add("chat-name");
    chatName.textContent = chat.username;

    avatar.appendChild(avatarUsername);
    chatMeta.appendChild(chatName);
    chatItem.append(avatar, chatMeta);

    chatItem.addEventListener("click", () => {
        openChat(chat);
    });

    return chatItem


}
function renderAvatar(profilePhotoId){
    if (profilePhotoId === "orange") {
        return "avatar--orange";
    }

    if (profilePhotoId === "blue") {
        return "avatar--blue";
    }

    if (profilePhotoId === "pink") {
        return "avatar--pink";
    }

    if (profilePhotoId === "green") {
        return "avatar--green";
    }

    if (profilePhotoId === "purple") {
        return "avatar--purple";
    }

    if (profilePhotoId === "yellow") {
        return "avatar--yellow";
    }
}
const navbar = document.getElementById("navbar")
function openChat(chat) {
    activeChat = chat;
    activeChatUserId = chat.userId;
    temporaryUser = null;
    //renderNavbar(chat)
    for (let i = 0; i < chatsList.length; i++) {
        if (chatsList[i].chatId === chat.chatId) {

            const chatItem = document.querySelectorAll('.chat-item')[i];
            const lastMessageSpan = chatItem.querySelector('.chat-last-message');

            if (lastMessageSpan) {
                lastMessageSpan.remove();
            }
        }
    }
    renderChatArea(chat.username, false, chat.profilePhotoId);
    watchPresence(chat.userId);


}

async function loadUserPresence(userId, version) {
    try {
        const response = await fetch(`/api/users/${userId}/presence`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to load presence: ${response.status}`);
        }

        const presence = await response.json();

        if (version !== presenceVersion) return;
        if (activeChat?.userId !== userId) return;

        renderPresence(presence);

    } catch (error) {
        console.error("Error loading presence:", error);
    }
}
function renderPresence(presence) {
    if (presence.online) {
        userPresence.textContent = "Online";
        userPresence.classList.add("online");
    } else {
        userPresence.textContent = "Offline";
        userPresence.classList.remove("online");
    }
}
function renderChatArea(username, isTemporary, profilePhotoId){
    userPresence.textContent = "";
    userPresence.classList.remove("online");
    navbar.querySelector(".avatar-username").textContent =  username.slice(0, 2).toUpperCase();
    navbar.querySelector(".chat-name").textContent = username;
    navbarAvatar.className = "";
    navbarAvatar.classList.add("avatar");
    navbarAvatar.classList.add(renderAvatar(profilePhotoId));

    chatArea.classList.remove("hidden");
    if (!isTemporary){
        loadmessages(activeChat.chatId)

    }else{
        loadmessages();
    }
}

async function loadmessages(chatId){
    if (chatId == null) {
        messageList.replaceChildren();
        return;
    }
    try{
        const response = await fetch(`/api/messages/chat/${chatId}`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error("Failed to load messages");
        }

        const messages = await response.json();

        console.log(messages);
        renderMessages(messages);

    }catch (error){
        console.error("Error loading messages:", error);
    }

}

function renderMessages(messages) {
    messageList.replaceChildren();

    messages.forEach(message => {
        if (message.type === "TEXT") {
            const messageItem = createMessageItem(message);
            messageList.appendChild(messageItem);
        } else if (message.type === "IMAGE") {
            const imageItem = createImageItem(message);
            messageList.appendChild(imageItem);
        }
    });

    messageArea.scrollTop = messageArea.scrollHeight;
}

function createMessageItem(message){
    const messageItem = document.createElement("li");
    const bubble = document.createElement("div");
    const time = document.createElement("div");
    time.classList.add("time");
    const formatted =
        message.sentAt.slice(8, 10) + "." +
        message.sentAt.slice(5, 7) + "." +
        message.sentAt.slice(0, 4) + ", " +
        message.sentAt.slice(11, 16);

    time.textContent = formatted;
    if(message.senderId === activeChatUserId){
        messageItem.classList.add("message-in");
            bubble.classList.add("buble-in");
            bubble.textContent = message.content;

    }else{
        messageItem.classList.add("message-out");
            bubble.classList.add("buble-out");
            bubble.textContent = message.content;

    }
    bubble.appendChild(time);
    messageItem.appendChild(bubble);

    return messageItem;

}

function createImageItem(message) {
    const messageItem = document.createElement("li");
    const img = document.createElement("img");

    img.classList.add("msg-img");

    if (message.senderId === activeChatUserId) {
        messageItem.classList.add("message-in");
    } else {
        messageItem.classList.add("message-out");
    }

    loadImage(img, message.content);

    messageItem.appendChild(img);

    return messageItem;
}
async function loadImage(img, imagePath) {
    try {
        const response = await fetch(imagePath, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error("Failed to load image");
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);

        img.onload = () => {
            URL.revokeObjectURL(url);
            bindImageViewer(img, blob);};
        img.onerror = () => URL.revokeObjectURL(url);

        img.src = url;

    } catch (error) {
        console.error(error);
        img.alt = "Failed to load image";
    }
}

async function handleSend() {
    if (temporaryUser) {
        await sendFirstMessage();
        return;
    }

    if (activeChat) {
        await sendMessage();
    }
}
async function sendMessage(){
    const content = messageInput.value.trim();
    if (!content) return;
    if (!activeChat) return;

    try{
        const response = await fetch(`/api/messages/chat/${activeChat.chatId}`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ content })
        });

        if (!response.ok) {
            throw new Error("Failed to send message");
        }
        const message = await response.json();
        const messageItem = createMessageItem(message);
        messageList.appendChild(messageItem);
        messageArea.scrollTop = messageArea.scrollHeight;
        messageInput.value = "";




    }catch(error){
        console.error("Error sending message:", error);
    }
}

async function sendFirstMessage(){
    const content = messageInput.value.trim();
    if (!content) return;
    if (!temporaryUser) return;

    try{
        const response = await fetch("/api/messages/startchat", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                recipientId: temporaryUser.id,
                content: content
            })
        });
        if (!response.ok) {
            throw new Error("Failed to start chat");
        }

        const message = await response.json();

        console.log(message);
        messageInput.value = "";

        loadChats();


    }catch (error){
        console.error("Error sending message:", error);
    }

}

async function findUser(){
    const tag = searchInput.value.trim();
    try{
        const response = await fetch(`/api/users/search?tag=${encodeURIComponent(tag)}`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to find user: ${response.status}`);
        }



        const user = await response.json();
        if (user.id === currentUserId) {
            throw new Error("You cannot message yourself");
        }

        const existingChat = chatsList.find(chat => chat.userId === user.id);
        if (existingChat) {
            openChat(existingChat);
            return;
        }
        console.log(user);
        temporaryUser = user;
        activeChat = null;

        watchPresence(null);

        renderChatArea(user.username, true, user.profilePhotoId);



    }catch (error){
        console.error("Error finding user:", error);

        searchInput.classList.add("search-error");

        clearTimeout(searchErrorTimeout);

        searchErrorTimeout = setTimeout(() => {
            searchInput.classList.remove("search-error");
        }, 500);
    }

}
function connectWebSocket() {
    stompClient = new StompJs.Client({
        webSocketFactory: () => new SockJS(`${window.location.origin}/ws`),

        connectHeaders: {
            Authorization: `Bearer ${token}`
        },

        reconnectDelay: 5000,

        debug: () => {}
    });

    stompClient.onConnect = () => {
        console.log("WebSocket connected");

        stompClient.subscribe("/user/queue/messages", (frame) => {
            const message = JSON.parse(frame.body);

            receiveMessage(message);
        });

        presenceSubscription = null;

        if (activeChat) {
            watchPresence(activeChat.userId);
        }
    };

    stompClient.onStompError = (frame) => {
        console.error("WebSocket error:", frame.headers["message"]);
    };

    stompClient.onWebSocketError = (error) => {
        console.error("WebSocket connection error:", error);
    };

    stompClient.activate();
}

function receiveMessage(message) {
    console.log("Received real-time message:", message);
    if (activeChat && message.chatId === activeChat.chatId) {
        const messageItem = message.type === "IMAGE"
            ? createImageItem(message)
            : createMessageItem(message);

        messageList.appendChild(messageItem);

        messageArea.scrollTop = messageArea.scrollHeight;
        return;
    }else{
        for(let i=0;i<chatsList.length;i++){
            if(chatsList[i].chatId === message.chatId){
                const chatItem = document.querySelectorAll('.chat-item')[i];
                const newMessageSpan = document.createElement("span");
                const lastMessageSpan = chatItem.querySelector('.chat-last-message');
                if(!lastMessageSpan){
                    newMessageSpan.classList.add("chat-last-message");
                    newMessageSpan.textContent = "New Message";
                    const chatMetaDiv = chatItem.querySelector('.chat-meta');
                    chatMetaDiv.appendChild(newMessageSpan);
                }


            }
        }

    }



}
// opening viewer
function bindImageViewer(img, blob) {
    img.tabIndex = 0;
    img.alt = "Chat photo";
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "Open photo");

    const open = () => {
        if (viewer.classList.contains("active")) return;

        opener = img;
        fullImage.src = URL.createObjectURL(blob);
        fullImage.alt = img.alt;

        resetZoom();

        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        viewer.classList.add("active");
        viewer.setAttribute("aria-hidden", "false");

        document.getElementById("close").focus();
        document.querySelector(".messenger").inert = true;
    };

    img.addEventListener("click", open);

    img.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
        }
    });
}
function updateImage() {
    fullImage.style.transform =
        `translate(${x}px, ${y}px) scale(${scale})`;

    zoomLevel.textContent = `${Math.round(scale * 100)}%`;

    fullImage.classList.toggle("zoomed", scale > 1);
}

function resetZoom() {
    scale = 1;
    x = 0;
    y = 0;

    updateImage();
}
function zoom(
    next,
    mouseX = viewer.clientWidth / 2,
    mouseY = viewer.clientHeight / 2
) {
    const old = scale;

    scale = Math.max(1, Math.min(5, next));

    const rect = viewer.getBoundingClientRect();

    const cx = mouseX - rect.left - rect.width / 2;
    const cy = mouseY - rect.top - rect.height / 2;

    x = cx - (cx - x) * scale / old;
    y = cy - (cy - y) * scale / old;

    if (scale === 1) {
        x = 0;
        y = 0;
    }

    updateImage();
}
viewer.addEventListener("wheel", e => {
    if (!viewer.classList.contains("active")) return;

    e.preventDefault();

    const delta = e.deltaY * (
        e.deltaMode === 1 ? 16 :
            e.deltaMode === 2 ? viewer.clientHeight : 1
    );

    zoom(
        scale * Math.exp(-delta * 0.002),
        e.clientX,
        e.clientY
    );

}, { passive: false });
fullImage.addEventListener("pointerdown", e => {
    if (scale <= 1 || e.button !== 0 || drag) return;

    drag = {
        id: e.pointerId,
        x: e.clientX - x,
        y: e.clientY - y
    };

    fullImage.setPointerCapture(e.pointerId);
    fullImage.classList.add("dragging");
});

fullImage.addEventListener("pointermove", e => {
    if (!drag || drag.id !== e.pointerId) return;

    x = e.clientX - drag.x;
    y = e.clientY - drag.y;

    updateImage();
});

function stopDragging() {
    const old = drag;
    drag = null;

    if (old && fullImage.hasPointerCapture(old.id)) {
        fullImage.releasePointerCapture(old.id);
    }

    fullImage.classList.remove("dragging");
}

["pointerup", "pointercancel", "lostpointercapture"]
    .forEach(type => {
        fullImage.addEventListener(type, e => {
            if (drag && drag.id === e.pointerId) {
                stopDragging();
            }
        });
    });
fullImage.addEventListener("dblclick", e => {
    zoom(
        scale === 1 ? 2 : 1,
        e.clientX,
        e.clientY
    );
});

document.getElementById("zoomIn").onclick = () => {
    zoom(scale + 0.25);
};

document.getElementById("zoomOut").onclick = () => {
    zoom(scale - 0.25);
};

function closeViewer() {
    if (!viewer.classList.contains("active")) return;

    stopDragging();

    viewer.classList.remove("active");

    document.body.style.overflow = previousOverflow;
    document.querySelector(".messenger").inert = false;

    opener?.focus({ preventScroll: true });
    opener = null;

    viewer.setAttribute("aria-hidden", "true");

    URL.revokeObjectURL(fullImage.src);
    fullImage.removeAttribute("src");

    resetZoom();
}

document.getElementById("close").onclick = closeViewer;

viewer.addEventListener("click", e => {
    if (e.target === viewer) {
        closeViewer();
    }
});
document.addEventListener("keydown", e => {
    if (!viewer.classList.contains("active")) return;

    if (e.key === "Escape") closeViewer();

    if (e.key === "+" || e.key === "=") {
        zoom(scale + 0.25);
    }

    if (e.key === "-") {
        zoom(scale - 0.25);
    }
});

function watchPresence(userId) {

    if (stompClient?.connected) {
        presenceSubscription?.unsubscribe();
    }

    presenceSubscription = null;

    const version = ++presenceVersion;

    if (userId == null) return;

    if (stompClient?.connected) {
        presenceSubscription = stompClient.subscribe(
            `/topic/presence/${userId}`,
            frame => {
                const presence = JSON.parse(frame.body);

                if (activeChat?.userId !== presence.userId) return;

                presenceVersion++;

                console.log("Presence update:", presence);

                renderPresence(presence);
            }
        );
    }

    loadUserPresence(userId, version);
}



connectWebSocket();
loadChats();