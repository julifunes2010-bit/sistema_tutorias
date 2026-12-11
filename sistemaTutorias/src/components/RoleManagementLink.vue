<template>
  <router-link v-if="visible" to="/gestion" class="menu-item">
    <slot />
  </router-link>
</template>

<script setup>
import { onMounted, ref } from "vue"
import { getCurrentRole, roleCanManageAppointments } from "../lib/roles.js"

const visible = ref(false)

onMounted(async () => {
  visible.value = roleCanManageAppointments(await getCurrentRole())
})
</script>
