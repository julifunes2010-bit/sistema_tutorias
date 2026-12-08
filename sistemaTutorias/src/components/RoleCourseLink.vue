<template>
  <router-link v-if="visible" to="/cursos" class="menu-item" :class="{ active }">
    <slot />
  </router-link>
</template>

<script setup>
import { onMounted, ref } from "vue"
import { getCurrentRole, roleCanAccessCourses } from "../lib/roles.js"

defineProps({ active: { type: Boolean, default: false } })

const visible = ref(false)

onMounted(async () => {
  const role = await getCurrentRole()
  visible.value = roleCanAccessCourses(role)
})
</script>
