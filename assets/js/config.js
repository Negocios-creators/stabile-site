/* Conexão com o banco da Stabile (Supabase). A chave "anon" é pública por natureza:
   ela só deixa ler o que está publicado e mandar lead. Quem edita é só o admin logado. */
window.STABILE_DB = {
  url: 'https://hjqdlgrydrzousvmilsg.supabase.co',   /* ex.: https://xxxx.supabase.co  (preencher quando o projeto for criado) */
  anon: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhqcWRsZ3J5ZHJ6b3Vzdm1pbHNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzOTQ0NjgsImV4cCI6MjExMTk3MDQ2OH0.94sjAUR7XHzc2vJ2t4W_Av4UqT5cR3yapqt9b0KuQw0'   /* chave anon public do projeto */
};
