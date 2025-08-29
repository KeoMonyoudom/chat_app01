<template>
  <div class="flex h-screen max-w-6xl mx-auto bg-gray-100 shadow-lg rounded-lg overflow-hidden">
    <!-- Sidebar -->
    <aside class="w-64 bg-gray-800 text-white flex flex-col justify-between">
      <div>
        <div class="p-4 font-bold text-xl border-b border-gray-700">LiveChat</div>

        <!-- Rooms -->
        <div class="flex-1 overflow-y-auto">
          <h3 class="px-4 mt-2 mb-1 text-gray-400 uppercase text-xs">Rooms</h3>
          <ul>
            <li v-for="r in rooms" :key="r"
                @click="changeRoom(r)"
                :class="{'bg-gray-700': r === room}"
                class="p-3 cursor-pointer hover:bg-gray-700 rounded">
              {{ r }}
            </li>
          </ul>

          <!-- Online Users -->
          <h3 class="px-4 mt-4 mb-1 text-gray-400 uppercase text-xs">Online Users</h3>
          <transition-group name="fade" tag="ul">
            <li v-for="u in onlineUsers" :key="u.id" class="p-2 flex items-center gap-2">
              <span class="h-2 w-2 rounded-full bg-green-500"></span>
              <span>{{ u.username }}</span>
            </li>
          </transition-group>
        </div>
      </div>

      <!-- Username & Logout -->
      <div class="p-4 border-t border-gray-700 flex flex-col gap-2">
        <div class="text-gray-300 font-semibold">{{ user.username }}</div>
        <button @click="logout"
                class="bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg transition">
          Logout
        </button>
      </div>
    </aside>

    <!-- Chat Area -->
    <div class="flex-1 flex flex-col bg-gray-100">
      <!-- Messages -->
      <div class="flex-1 p-4 overflow-y-auto space-y-3" ref="messageContainer">
        <div v-for="m in messages" :key="m._id"
             :class="m.userId===user.id ? 'flex justify-end' : 'flex justify-start'">
          <div class="flex items-end gap-2" :class="m.userId===user.id ? 'flex-row-reverse' : ''">
            <img v-if="m.userAvatar" :src="m.userAvatar" class="h-8 w-8 rounded-full"/>
            <div :class="m.userId===user.id ? 'bg-blue-500 text-white' : 'bg-white text-gray-800'"
                 class="p-3 rounded-xl max-w-xs break-words shadow-sm">
              <div class="font-semibold text-sm">{{ m.username }}</div>
              <div>{{ m.text }}</div>
              <div class="text-xs text-gray-300 mt-1 flex justify-between">
                <span>{{ new Date(m.createdAt).toLocaleTimeString() }}</span>
                <span>{{ (m.readBy||[]).length }} read</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Typing indicator -->
        <div v-if="typingUsers.length" class="text-sm text-gray-500 italic">
          {{ typingUsers.join(', ') }} typing...
        </div>
      </div>

      <!-- Input Bar -->
      <div class="p-4 border-t border-gray-300 flex gap-2">
        <textarea v-model="text"
                  @input="onTyping"
                  @keydown.enter.prevent="!$event.shiftKey && send()"
                  placeholder="Type a message..."
                  class="flex-1 p-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none h-12"></textarea>
        <button @click="send"
                class="bg-blue-500 text-white px-6 rounded-xl hover:bg-blue-600">Send</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { io } from 'socket.io-client'
import api from '../api.js'
import { getToken, getUser, clearAuth } from '../store.js'
import { useRouter } from 'vue-router'

const router = useRouter()
const messages = ref([])
const rooms = ref(['lobby','UX/UI','FrontEnd','Backend','Testing/QA','test1'])
const room = ref('lobby')
const text = ref('')
const user = getUser()
const token = getToken()
const onlineUsers = ref([])
const typingUsers = ref([])
const messageContainer = ref(null)

let socket
let typingTimer

// --- Connect to Socket.IO ---
function connect() {
  socket = io('http://localhost:4000', {
    auth: { token },
    transports: ['websocket']
  })

  socket.on('connect_error', err => console.error('Socket connection error:', err.message))

  // Online users update
  socket.on('online:update', users => onlineUsers.value = users)

  // Receive chat message
  socket.on('chat:message', m => {
    if (m.room === room.value) {
      messages.value.push(m)
      scroll()
      markReadVisible()
    }
  })

  // Typing indicator
  socket.on('typing:update', ({ username, isTyping, room: r }) => {
    if (r !== room.value || username === user.username) return
    if (isTyping) {
      if (!typingUsers.value.includes(username)) typingUsers.value.push(username)
    } else {
      typingUsers.value = typingUsers.value.filter(u => u !== username)
    }
  })

  // Read receipt updates
  socket.on('read:update', updatedMessages => {
    updatedMessages.forEach(u => {
      const msg = messages.value.find(m => m._id === u._id)
      if (msg) msg.readBy = u.readBy
    })
  })

  socket.emit('room:join', room.value)
}

// --- Load messages from API ---
async function load() {
  const res = await api.get(`/messages?room=${encodeURIComponent(room.value)}`, {
    headers: { Authorization: 'Bearer ' + token }
  })
  messages.value = res.data
  scroll()
  markReadVisible()
}

// --- Change room ---
function changeRoom(r) {
  room.value = r
  messages.value = []
  typingUsers.value = []
  socket.emit('room:join', r)
  load()
}

// --- Send message ---
function send() {
  if (!text.value.trim()) return
  socket.emit('chat:message', { text: text.value.trim(), room: room.value })
  text.value = ''
  socket.emit('typing', { room: room.value, username: user.username, isTyping: false })
}

// --- Typing handler ---
function onTyping() {
  socket.emit('typing', { room: room.value, username: user.username, isTyping: true })
  clearTimeout(typingTimer)
  typingTimer = setTimeout(() => {
    socket.emit('typing', { room: room.value, username: user.username, isTyping: false })
  }, 1200)
}

// --- Scroll chat to bottom ---
function scroll() {
  nextTick(() => {
    messageContainer.value?.scrollTo({ top: messageContainer.value.scrollHeight, behavior: 'smooth' })
  })
}

// --- Mark messages as read ---
async function markReadVisible() {
  const unreadIds = messages.value
    .filter(m => !(m.readBy || []).includes(user.id))
    .map(m => m._id)

  if (unreadIds.length) {
    await api.post('/messages/read', { messageIds: unreadIds }, { headers: { Authorization: 'Bearer ' + token } })
    socket.emit('message:read', { messageIds: unreadIds, room: room.value })
  }
}

// --- Logout ---
function logout() {
  clearAuth()
  router.push('/login')
}

// --- Lifecycle Hooks ---
onMounted(() => { connect(); load() })
onBeforeUnmount(() => socket?.disconnect())
</script>

<style>
.fade-enter-active, .fade-leave-active { transition: all 0.3s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(-5px); }
</style>
