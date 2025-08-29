<template>
  <div class="flex items-center justify-center min-h-screen bg-gray-100">
    <div class="w-full max-w-sm bg-white p-8 rounded-xl shadow-lg border border-gray-200">
      <h2 class="text-2xl font-bold text-center text-gray-800 mb-6">Welcome Back</h2>
      
      <div class="space-y-4">
        <input
          v-model="emailOrUsername"
          placeholder="Email or Username"
          class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
        />
        
        <input
          v-model="password"
          type="password"
          placeholder="Password"
          class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
        />
      </div>

      <button
        @click="login"
        class="w-full mt-6 bg-blue-500 text-white font-semibold py-3 rounded-lg hover:bg-blue-600 transition"
      >
        Login
      </button>

      <p class="mt-4 text-center text-gray-500 text-sm">
        Don't have an account?
        <router-link to="/signup" class="text-blue-500 hover:underline">Sign Up</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import api from '../api.js'
import { setAuth } from '../store.js'
import { useRouter } from 'vue-router'
import { ref } from 'vue'
import "tailwindcss";
const router = useRouter()
const emailOrUsername = ref('')
const password = ref('')

async function login() {
  try {
    const { data } = await api.post('/auth/login', {
      emailOrUsername: emailOrUsername.value,
      password: password.value
    })
    setAuth(data.token, data.user)
    router.push('/chat')
  } catch (err) {
    alert(err.response?.data?.message || err.message)
  }
}
</script>
