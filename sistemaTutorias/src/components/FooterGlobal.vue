<template>
  <footer class="global-footer">
    <p class="contact-title">Comunicate con nosotros</p>
    <div class="contact-info">
      <a href="tel:+5493548320643">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M6.6 3.5h3l1.5 4-2 1.6a15 15 0 0 0 5.8 5.8l1.6-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7 2 2 0 0 1 6.6 3.5Z" />
        </svg>
        +54 9 3548 32-0643
      </a>
      <a href="mailto:jfqmw@esc.edu.ar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
        jfqmw@esc.edu.ar
      </a>
    </div>
    <p class="copyright">© {{ new Date().getFullYear() }} Tutorías ProA · Sistema de tutorías</p>
  </footer>
</template>

<style scoped>
.global-footer {
  grid-column: 1 / -1;
  width: 100%;
  padding: 22px 24px 18px;
  border-top: 1px solid var(--color-border, #dcdcdc);
  background: var(--color-background-soft, #fff);
  color: var(--color-text, #666);
  text-align: center;
}

.contact-title {
  margin: 0 0 12px;
  color: inherit;
  font-size: 14px;
}

.contact-info {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px 32px;
}

.contact-info a {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: inherit;
  font-size: 13px;
  text-decoration: none;
}

.contact-info a:hover {
  text-decoration: underline;
}

.contact-info svg {
  width: 16px;
  height: 16px;
}

.copyright {
  margin: 14px 0 0;
  color: inherit;
  font-size: 12px;
  opacity: 0.75;
}
</style>
