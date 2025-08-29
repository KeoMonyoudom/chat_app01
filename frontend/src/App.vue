<template>
  <div class="min-h-screen flex flex-col">
  

    <!-- Main content -->
    <main class="flex-1 overflow-auto">
      <router-view/>
    </main>
  </div>
</template>

<script setup>
// import "tailwindcss";
// import { getUser, clearAuth } from './store.js'
// import { useRouter } from 'vue-router'

// const router = useRouter()
// const user = getUser()

// function logout() {
//   clearAuth()
//   router.push('/login')
// }
</script>
