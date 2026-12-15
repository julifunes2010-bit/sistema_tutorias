<template>
  <div class="app-shell" :class="{ 'with-persistent-menu': mostrarMenu }">
    <MenuLateral v-if="mostrarMenu" />
    <div class="route-content">
      <router-view />
    </div>
  </div>
</template>

<script>
import MenuLateral from "./components/MenuLateral.vue"

export default {
  components: { MenuLateral },

  computed: {
    mostrarMenu() {
      const rutasPublicas = ["/", "/register", "/recuperar"]
      return !rutasPublicas.includes(this.$route.path)
    }
  }
}
</script>

<style>
.app-shell {
  display: contents;
}

.app-shell.with-persistent-menu {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  min-height: 100vh;
}

.route-content {
  min-width: 0;
}

@media (max-width: 700px) {
  .app-shell.with-persistent-menu {
    grid-template-columns: minmax(0, 1fr);
  }
}

.app-shell.with-persistent-menu .home > .sidebar,
.app-shell.with-persistent-menu .courses-page > .sidebar,
.app-shell.with-persistent-menu .settings-page > .sidebar {
  display: none;
}

.app-shell.with-persistent-menu .home {
  display: block;
}

.app-shell.with-persistent-menu .home .main-content {
  width: 100%;
  margin-left: 0;
}

.app-shell.with-persistent-menu .settings-content {
  width: 100%;
  max-width: none;
}
</style>