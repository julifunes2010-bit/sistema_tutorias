<template>
  <router-link v-if="visible" to="/nueva-citacion" v-bind="$attrs">
    <slot />
  </router-link>
</template>

<script setup>
import { onMounted, ref } from "vue"
import { getCurrentRole, roleCanCreateAppointments } from "../lib/roles.js"

defineOptions({ inheritAttrs: false })

const visible = ref(false)

onMounted(async () => {
  visible.value = roleCanCreateAppointments(await getCurrentRole())
})
</script>
