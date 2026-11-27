import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { homeGuard } from './core/guards/home.guard';
import { platformAdminGuard } from './core/guards/platform-admin.guard';
import { platformAdminOrProfileGuard } from './core/guards/platform-admin-or-profile.guard';
import { profileGuard } from './core/guards/profile.guard';
import { profileOrPlatformAdminGuard } from './core/guards/profile-or-platform-admin.guard';
import { subscriptionGuard } from './core/guards/subscription.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/landing/pages/home/home.component').then((m) => m.HomeComponent),
    title: 'Comanda Única — Sistema de comanda digital para bares e restaurantes'
  },
  {
    path: 'entrar',
    loadComponent: () => import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
    title: 'Entrar — Comanda Única'
  },
  {
    path: 'recuperar-senha',
    loadComponent: () =>
      import('./features/auth/pages/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
    title: 'Recuperar Senha — Comanda Única'
  },
  {
    path: 'criar-conta',
    loadComponent: () => import('./features/auth/pages/register/register.component').then((m) => m.RegisterComponent),
    title: 'Criar conta grátis: sistema de comanda digital | Comanda Única'
  },
  {
    path: 'ativar-conta/:token',
    loadComponent: () =>
      import('./features/auth/pages/activate-account/activate-account.component').then((m) => m.ActivateAccountComponent),
    title: 'Ativar Conta — Comanda Única'
  },
  {
    // Fora da árvore de /painel de propósito: AdminLayoutComponent já dispara chamadas com a
    // empresa selecionada assim que monta (perfil, logo, menu por perfil — ver
    // AdminLayoutComponent#syncProfileImages), então a escolha precisa acontecer ANTES dele montar,
    // não como mais uma rota filha dele. Só authGuard (precisa estar logado) — quem chega aqui sem
    // se enquadrar é mandado de volta ao painel pelo próprio componente (ver
    // AuthService#shouldChooseCompany).
    path: 'escolher-empresa',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/pages/choose-company/choose-company.component').then((m) => m.ChooseCompanyComponent),
    title: 'Escolha sua empresa — Comanda Única'
  },
  {
    path: 'painel',
    canActivate: [authGuard],
    canActivateChild: [subscriptionGuard],
    loadComponent: () => import('./features/admin/layout/admin-layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', canActivate: [homeGuard], children: [] },
      {
        // Sem profileGuard: um funcionário sem permissão de assinatura também pode cair aqui
        // (quando o backend bloqueia o acesso com 402) — a tela mostra "peça ao proprietário".
        path: 'assinatura',
        loadComponent: () => import('./features/admin/pages/assinatura/assinatura.component').then((m) => m.AssinaturaComponent),
        title: 'Assinatura — Comanda Única'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/admin/pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
        title: 'Dashboard — Comanda Única'
      },
      {
        path: 'comandas',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER'])],
        loadComponent: () => import('./features/admin/pages/comandas/comandas.component').then((m) => m.ComandasComponent),
        title: 'Comandas — Comanda Única'
      },
      {
        // Tela própria (não mais um modal por cima de "Comandas") — dá mais espaço pro
        // fluxo de escolher mesa/montar o pedido, principalmente no celular. Espelha o
        // cardápio digital do cliente (web-comanda-unica-menu): catálogo + carrinho flutuante
        // aqui, comanda já lançada numa rota separada (ver comanda/:tableId abaixo).
        path: 'comandas/lancar-pedido',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER'])],
        loadComponent: () =>
          import('./features/admin/pages/lancar-pedido/lancar-pedido.component').then((m) => m.LancarPedidoComponent),
        title: 'Lançar Pedido — Comanda Única'
      },
      {
        // Equivalente à rota /comanda do cardápio digital do cliente — separada da tela de
        // montar pedido pra não pesar a mesma página com um catálogo de produtos e uma lista
        // grande de pedidos já lançados ao mesmo tempo.
        path: 'comandas/lancar-pedido/comanda/:tableId',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER'])],
        loadComponent: () =>
          import('./features/admin/pages/comanda-mesa/comanda-mesa.component').then((m) => m.ComandaMesaComponent),
        title: 'Comanda da Mesa — Comanda Única'
      },
      {
        path: 'mesas',
        canActivate: [profileGuard(['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'])],
        loadComponent: () => import('./features/admin/pages/tables/tables.component').then((m) => m.TablesComponent),
        title: 'Mesas — Comanda Única'
      },
      {
        path: 'cardapio',
        canActivate: [profileGuard(['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'])],
        loadComponent: () => import('./features/admin/pages/menu/menu.component').then((m) => m.MenuComponent),
        title: 'Cardápio — Comanda Única'
      },
      {
        path: 'pedidos',
        loadComponent: () => import('./features/admin/pages/pedidos/pedidos.component').then((m) => m.PedidosComponent),
        title: 'Pedidos — Comanda Única'
      },
      {
        path: 'reservas',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'WAITER'])],
        loadComponent: () => import('./features/admin/pages/reservas/reservas.component').then((m) => m.ReservasComponent),
        title: 'Reservas — Comanda Única'
      },
      {
        // Recepção: leitura do Passe de Consumo na saída (só libera com a comanda quitada).
        path: 'controle-saida',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER'])],
        loadComponent: () =>
          import('./features/admin/pages/controle-saida/controle-saida.component').then((m) => m.ControleSaidaComponent),
        title: 'Controle de Saída — Comanda Única'
      },
      {
        // Rodízio: entrada com o Passe de Consumo (tipo + adultos/crianças) e cadastro dos tipos.
        path: 'rodizio',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER'])],
        loadComponent: () => import('./features/admin/pages/rodizio/rodizio.component').then((m) => m.RodizioComponent),
        title: 'Rodízio — Comanda Única'
      },
      {
        path: 'passes-consumo',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER'])],
        loadComponent: () =>
          import('./features/admin/pages/passes-consumo/passes-consumo.component').then((m) => m.PassesConsumoComponent),
        title: 'Passes de Consumo — Comanda Única'
      },
      {
        path: 'servicos',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER'])],
        loadComponent: () => import('./features/admin/pages/servicos/servicos.component').then((m) => m.ServicosComponent),
        title: 'Serviços — Comanda Única'
      },
      {
        path: 'financeiro',
        canActivate: [profileOrPlatformAdminGuard(['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'])],
        loadComponent: () =>
          import('./features/admin/pages/extrato-financeiro/extrato-financeiro.component').then((m) => m.ExtratoFinanceiroComponent),
        title: 'Extrato Financeiro — Comanda Única'
      },
      {
        path: 'vendas-nota-fiscal',
        canActivate: [profileOrPlatformAdminGuard(['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'])],
        loadComponent: () =>
          import('./features/admin/pages/vendas-nota-fiscal/vendas-nota-fiscal.component').then((m) => m.VendasNotaFiscalComponent),
        title: 'Vendas para Nota Fiscal — Comanda Única'
      },
      {
        path: 'configuracoes/dados-fiscais',
        canActivate: [profileGuard(['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'])],
        loadComponent: () =>
          import('./features/admin/pages/settings/dados-fiscais/dados-fiscais.component').then((m) => m.DadosFiscaisComponent),
        title: 'Dados Fiscais — Comanda Única'
      },
      {
        path: 'cobrancas-plataforma',
        canActivate: [platformAdminGuard],
        loadComponent: () =>
          import('./features/admin/pages/cobrancas-plataforma/cobrancas-plataforma.component').then((m) => m.CobrancasPlataformaComponent),
        title: 'Cobranças da Plataforma — Comanda Única'
      },
      {
        path: 'financeiro-plataforma',
        canActivate: [platformAdminGuard],
        loadComponent: () =>
          import('./features/admin/pages/financeiro-plataforma/financeiro-plataforma.component').then((m) => m.FinanceiroPlataformaComponent),
        title: 'Financeiro Comanda Única — Comanda Única'
      },
      {
        path: 'relatorio-estabelecimentos',
        canActivate: [platformAdminGuard],
        loadComponent: () =>
          import('./features/admin/pages/relatorio-estabelecimentos/relatorio-estabelecimentos.component').then(
            (m) => m.RelatorioEstabelecimentosComponent
          ),
        title: 'Relatório de Estabelecimentos — Comanda Única'
      },
      {
        path: 'campanhas',
        canActivate: [platformAdminOrProfileGuard(['COMMERCIAL'])],
        loadComponent: () => import('./features/admin/pages/campanhas/campanhas.component').then((m) => m.CampanhasComponent),
        title: 'Campanhas — Comanda Única'
      },
      {
        path: 'campanhas/:id',
        canActivate: [platformAdminOrProfileGuard(['COMMERCIAL'])],
        loadComponent: () =>
          import('./features/admin/pages/campanhas/campanha-detalhe.component').then((m) => m.CampanhaDetalheComponent),
        title: 'Lead — Comanda Única'
      },
      {
        path: 'videoaulas',
        canActivate: [platformAdminGuard],
        loadComponent: () => import('./features/admin/pages/videoaulas/videoaulas.component').then((m) => m.VideoaulasComponent),
        title: 'Videoaulas — Comanda Única'
      },
      {
        path: 'funcionarios',
        canActivate: [profileGuard(['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'])],
        loadComponent: () => import('./features/admin/pages/employees/employees.component').then((m) => m.EmployeesComponent),
        title: 'Funcionários — Comanda Única'
      },
      // "Geral" saiu do menu (era só um placeholder) — links antigos caem no perfil.
      {
        path: 'configuracoes',
        pathMatch: 'full',
        redirectTo: 'configuracoes/perfil'
      },
      {
        path: 'configuracoes/perfil',
        loadComponent: () => import('./features/admin/pages/settings/profile/profile.component').then((m) => m.ProfileComponent),
        title: 'Meu Perfil — Comanda Única'
      },
      {
        path: 'configuracoes/redefinir-senha',
        loadComponent: () => import('./features/admin/pages/settings/security/security.component').then((m) => m.SecurityComponent),
        title: 'Redefinir Senha — Comanda Única'
      },
      {
        path: 'configuracoes/assinatura-plataforma',
        canActivate: [platformAdminGuard],
        loadComponent: () =>
          import('./features/admin/pages/settings/subscription-pricing/subscription-pricing.component').then(
            (m) => m.SubscriptionPricingComponent
          ),
        title: 'Precificação da Assinatura — Comanda Única'
      },
      {
        path: 'configuracoes/pix-comanda',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER'])],
        loadComponent: () =>
          import('./features/admin/pages/settings/comanda-pix/comanda-pix.component').then((m) => m.ComandaPixComponent),
        title: 'Pagamento na Comanda — Comanda Única'
      },
      {
        path: 'configuracoes/impressoras',
        canActivate: [profileGuard(['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER'])],
        loadComponent: () =>
          import('./features/admin/pages/settings/printing/printing.component').then((m) => m.PrintingComponent),
        title: 'Impressoras e Setores — Comanda Única'
      },
      {
        path: 'configuracoes/mapa-salao',
        canActivate: [profileGuard(['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'])],
        loadComponent: () =>
          import('./features/admin/pages/settings/floor-plan/floor-plan-list.component').then((m) => m.FloorPlanListComponent),
        title: 'Mapa do Salão — Comanda Única'
      },
      {
        path: 'configuracoes/mapa-salao/:id',
        canActivate: [profileGuard(['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'])],
        loadComponent: () =>
          import('./features/admin/pages/settings/floor-plan/floor-plan-editor.component').then((m) => m.FloorPlanEditorComponent),
        title: 'Mapa do Salão — Comanda Única'
      },
      { path: '**', canActivate: [homeGuard], children: [] }
    ]
  },
  {
    // Pública (sem login): videoaulas cadastradas no menu "Videoaulas". Fora do prerender — a lista
    // vem da API no navegador. ?perfil=WAITER abre já filtrada.
    path: 'treinamento',
    loadComponent: () => import('./features/training/pages/training/training.component').then((m) => m.TrainingComponent),
    title: 'Treinamento: videoaulas da Comanda Única'
  },
  {
    path: 'termos-de-uso',
    loadComponent: () => import('./features/legal/pages/terms/terms.component').then((m) => m.TermsComponent),
    title: 'Termos de Uso — Comanda Única'
  },
  {
    path: 'politica-de-privacidade',
    loadComponent: () => import('./features/legal/pages/privacy/privacy.component').then((m) => m.PrivacyComponent),
    title: 'Política de Privacidade — Comanda Única'
  }
];
