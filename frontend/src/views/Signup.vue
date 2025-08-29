<template>
  <div class="flex items-center justify-center min-h-screen bg-gray-100">
    <div class="w-full max-w-sm bg-white p-8 rounded-xl shadow-lg border border-gray-200">
      <h2 class="text-2xl font-bold text-center text-gray-800 mb-6">Create Account</h2>
      
      <div class="space-y-4">
        <input
          v-model="name"
          placeholder="Full Name"
          class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
        />

        <input
          v-model="username"
          placeholder="Username"
          class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
        />

        <input
          v-model="email"
          placeholder="Email"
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
        @click="signup"
        class="w-full mt-6 bg-blue-500 text-white font-semibold py-3 rounded-lg hover:bg-blue-600 transition"
      >
        Create Account
      </button>

      <p class="mt-4 text-center text-gray-500 text-sm">
        Already have an account?
        <router-link to="/login" class="text-blue-500 hover:underline">Login</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import api from '../api.js'
import { useRouter } from 'vue-router'
import { ref } from 'vue'
import "tailwindcss";
const router = useRouter()
const name = ref('')
const username = ref('')
const email = ref('')
const password = ref('')

async function signup() {
  try {
    await api.post('/auth/register', {
      name: name.value,
      username: username.value,
      email: email.value,
      password: password.value
    })
    alert('Account created! Please login.')
    router.push('/login')
  } catch (err) {
    alert(err.response?.data?.message || err.message)
  }
}
</script>
