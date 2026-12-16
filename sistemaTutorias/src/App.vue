<template>
  <div class="app-shell" :class="{ 'with-persistent-menu': mostrarMenu }">
    <MenuLateral v-if="mostrarMenu" />
    <div class="route-content">
      <router-view />
    </div>
    <FooterGlobal />
  </div>
</template>

<script>
import MenuLateral from "./components/MenuLateral.vue"
import FooterGlobal from "./components/FooterGlobal.vue"

export default {
  components: { MenuLateral, FooterGlobal },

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
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-shell.with-persistent-menu {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto;
  min-height: 100vh;
}

.route-content {
  flex: 1 0 auto;
  min-width: 0;
}

.route-content .footer {
  display: none !important;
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