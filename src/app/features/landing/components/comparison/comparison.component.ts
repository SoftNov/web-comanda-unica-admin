import { Component } from '@angular/core';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';

interface ComparisonRow {
  others: string;
  ours: string;
}

@Component({
  selector: 'app-comparison',
  standalone: true,
  imports: [ScrollRevealDirective],
  templateUrl: './comparison.component.html',
  styleUrl: './comparison.component.scss'
})
export class ComparisonComponent {
  readonly rows: ComparisonRow[] = [
    { others: 'Mensalidade desde o primeiro dia', ours: 'Grátis até 5 mesas' },
    { others: 'Limite de usuários', ours: 'Usuários ilimitados' },
    { others: 'Limite de comandas', ours: 'Comandas ilimitadas' },
    { others: 'Funcionalidades bloqueadas por plano', ours: 'Todas as funcionalidades em qualquer plano' },
    { others: 'Percentual sobre as vendas', ours: 'Sem percentual sobre as vendas' },
    { others: 'Fidelidade e multa de cancelamento', ours: 'Sem fidelidade' }
  ];
}
