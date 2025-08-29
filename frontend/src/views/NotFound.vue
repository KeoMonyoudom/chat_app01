<template>
  <div class="flex flex-col items-center justify-center h-screen gap-4">
    <h1 class="text-3xl font-bold text-gray-700">404 - Page Not Found</h1>
    <p class="text-gray-500">The page you are looking for does not exist.</p>
    <button @click="goLogin"
            class="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition">
      Go to Login
    </button>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

function goLogin() {
  router.push('/login')
}
</script>

<style scoped>
/* optional custom styles */
</style>
