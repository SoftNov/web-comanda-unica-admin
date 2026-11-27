export interface MenuItem {
  label: string;
  icon: string;
  route?: string;
  // Quando informado, o item só aparece para usuários cujo profileCode na
  // empresa selecionada esteja nesta lista. Sem "roles", o item é visível a todos.
  roles?: string[];
  // Independente de empresa/perfil — só aparece para quem tem User.isPlatformAdmin=true (ver
  // AuthService.isPlatformAdmin). Não se combina com "roles": o painel financeiro da Comanda
  // Única fica fora do modelo de empresas.
  platformAdminOnly?: boolean;
  // Como platformAdminOnly, mas também aparece para quem tem um destes perfis em qualquer empresa
  // (ex: COMMERCIAL nas Campanhas) — espelha @RequirePlatformAdmin(allowProfiles) no backend.
  platformAdminOrProfiles?: string[];
  // Só aparece quando o estabelecimento usa o cartão de consumo (ver ConsumptionPassesService#enabled).
  requiresConsumptionPass?: boolean;
  children?: MenuItem[];
}

// Seção do menu lateral — só um rótulo (sempre visível, não colapsável) agrupando itens
// relacionados; não afeta roteamento nem permissões, é puramente organização visual. Uma seção
// sem nenhum item visível para o usuário atual some inteira (ver AdminLayoutComponent#menuSegments).
export interface MenuSegment {
  label: string;
  items: MenuItem[];
}

// Menu lateral customizável, organizado por segmento: adicione, remova ou reordene itens/seções
// aqui e o sidebar e o drawer mobile são atualizados automaticamente. Itens com "children" viram
// um grupo expansível (submenu) em vez de um link direto — só um grupo fica expandido por vez em
// toda a sidebar (ver AdminLayoutComponent#toggleGroup).
export const ADMIN_MENU_SEGMENTS: MenuSegment[] = [
  {
    label: 'Visão Geral',
    items: [{ label: 'Dashboard', icon: 'dashboard', route: '/painel/dashboard' }]
  },
  {
    label: 'Operação',
    items: [
      {
        label: 'Comandas',
        icon: 'receipt_long',
        route: '/painel/comandas',
        roles: ['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER']
      },
      { label: 'Pedidos', icon: 'point_of_sale', route: '/painel/pedidos' },
      {
        label: 'Reservas',
        icon: 'event_seat',
        route: '/painel/reservas',
        roles: ['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'WAITER']
      },
      {
        label: 'Rodízio',
        icon: 'restaurant',
        route: '/painel/rodizio',
        roles: ['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER'],
        requiresConsumptionPass: true
      },
      {
        label: 'Controle de Saída',
        icon: 'qr_code_scanner',
        route: '/painel/controle-saida',
        roles: ['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER'],
        requiresConsumptionPass: true
      },
      {
        label: 'Serviços Gerais',
        icon: 'support_agent',
        children: [
          {
            label: 'Serviços',
            icon: 'room_service',
            route: '/painel/servicos',
            roles: ['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER', 'WAITER']
          }
        ]
      }
    ]
  },
  {
    label: 'Cadastros',
    items: [
      {
        label: 'Mesas',
        icon: 'table_bar',
        children: [
          {
            label: 'Cadastro de Mesas',
            icon: 'table_restaurant',
            route: '/painel/mesas',
            roles: ['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER']
          },
          {
            label: 'Mapa do Salão',
            icon: 'map',
            route: '/painel/configuracoes/mapa-salao',
            roles: ['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER']
          }
        ]
      },
      { label: 'Cardápio', icon: 'restaurant_menu', route: '/painel/cardapio', roles: ['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'] },
      { label: 'Passes de Consumo', icon: 'qr_code_2', route: '/painel/passes-consumo', roles: ['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'] },
      { label: 'Funcionários', icon: 'groups', route: '/painel/funcionarios', roles: ['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'] }
    ]
  },
  {
    label: 'Comercial',
    items: [
      {
        label: 'Campanhas',
        icon: 'campaign',
        route: '/painel/campanhas',
        platformAdminOrProfiles: ['COMMERCIAL']
      }
    ]
  },
  {
    label: 'Treinamento',
    items: [
      {
        label: 'Videoaulas',
        icon: 'ondemand_video',
        route: '/painel/videoaulas',
        platformAdminOnly: true
      }
    ]
  },
  {
    label: 'Financeiro',
    items: [
      { label: 'Financeiro', icon: 'payments', route: '/painel/financeiro', roles: ['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'] },
      { label: 'Vendas para Nota Fiscal', icon: 'request_quote', route: '/painel/vendas-nota-fiscal', roles: ['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'] },
      { label: 'Dados Fiscais', icon: 'assignment', route: '/painel/configuracoes/dados-fiscais', roles: ['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'] },
      { label: 'Pagamento na Comanda', icon: 'contactless', route: '/painel/configuracoes/pix-comanda', roles: ['ADMIN', 'OWNER', 'COMMERCIAL', 'MANAGER'] },
      { label: 'Assinatura', icon: 'card_membership', route: '/painel/assinatura', roles: ['OWNER', 'COMMERCIAL', 'ADMIN'] },
      {
        label: 'Cobranças da Plataforma',
        icon: 'receipt_long',
        route: '/painel/cobrancas-plataforma',
        platformAdminOnly: true
      },
      {
        label: 'Relatório de Estabelecimentos',
        icon: 'summarize',
        route: '/painel/relatorio-estabelecimentos',
        platformAdminOnly: true
      },
      {
        label: 'Financeiro Comanda Única',
        icon: 'account_balance',
        route: '/painel/financeiro-plataforma',
        platformAdminOnly: true
      },
      {
        label: 'Preço da Assinatura',
        icon: 'sell',
        route: '/painel/configuracoes/assinatura-plataforma',
        platformAdminOnly: true
      }
    ]
  },
  {
    label: 'Configurações',
    items: [
      {
        label: 'Configurações',
        icon: 'settings',
        children: [
          { label: 'Meu perfil', icon: 'person', route: '/painel/configuracoes/perfil' },
          { label: 'Redefinir senha', icon: 'lock_reset', route: '/painel/configuracoes/redefinir-senha' },
          {
            label: 'Impressoras e Setores',
            icon: 'print',
            route: '/painel/configuracoes/impressoras',
            roles: ['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER', 'CASHIER']
          }
        ]
      }
    ]
  }
];
