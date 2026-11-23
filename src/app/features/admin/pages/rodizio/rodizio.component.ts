import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, ElementRef, HostListener, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, map, of, switchMap } from 'rxjs';
import { QrScannerComponent } from '../../../../shared/components/qr-scanner/qr-scanner.component';
import { RippleDirective } from '../../../../shared/directives/ripple.directive';
import { ConsumptionPassesService } from '../../../../shared/services/consumption-passes.service';
import { RodizioService, RodizioTypeResponse, SaveRodizioTypeRequest } from '../../../../shared/services/rodizio.service';
import { ApiErrorResponse, StaffOrderService } from '../../../../shared/services/staff-order.service';
import { TablesService } from '../../../../shared/services/tables.service';
import { autoDismiss } from '../../../../shared/utils/auto-dismiss.util';
import { AuthService } from '../../../auth/services/auth.service';

type RodizioTab = 'entrada' | 'tipos';

interface CheckInResult {
  passNumber?: number;
  token: string;
  typeName: string;
  people: string;
  total: number;
}

interface TypeForm {
  id: string | null;
  name: string;
  description: string;
  adultPrice: number | null;
  childPrice: number | null;
  displayOrder: number;
  active: boolean;
}

const MANAGER_PROFILES = ['OWNER', 'COMMERCIAL', 'ADMIN', 'MANAGER'];
const MAX_PEOPLE = 50;

// Rodízio com Passe de Consumo — página administrativa (o rodízio não aparece no cardápio).
// Entrada: na entrega do cartão, o atendente lê o passe, escolhe o tipo e informa adultos e
// crianças; o passe abre a comanda no Balcão já com o rodízio lançado (StaffOrderServiceImpl
// #checkInRodizio na api-comanda-unica-menu). Quando o cliente senta e escaneia a mesa (ou o garçom
// usa o cartão na mesa), a comanda sai do Balcão para ela. Tipos: cadastro com preço por adulto e
// por criança (só gestão).
@Component({
  selector: 'app-admin-rodizio',
  standalone: true,
  imports: [FormsModule, RippleDirective, QrScannerComponent],
  templateUrl: './rodizio.component.html',
  styleUrl: './rodizio.component.scss'
})
export class RodizioComponent implements OnInit, AfterViewInit {
  private readonly rodizioService = inject(RodizioService);
  private readonly staffOrderService = inject(StaffOrderService);
  private readonly tablesService = inject(TablesService);
  private readonly passesService = inject(ConsumptionPassesService);
  private readonly authService = inject(AuthService);

  private readonly currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  @ViewChild('tokenInput') private tokenInput?: ElementRef<HTMLInputElement>;

  readonly passEnabled = this.passesService.enabled;
  readonly canManage = computed(() => MANAGER_PROFILES.includes(this.authService.selectedCompany()?.profileCode ?? ''));
  readonly activeTab = signal<RodizioTab>('entrada');

  // --- Tipos (compartilhado pelas duas abas) ---------------------------------------
  readonly types = signal<RodizioTypeResponse[]>([]);
  readonly activeTypes = computed(() => this.types().filter((type) => type.active));
  readonly isLoadingTypes = signal(true);
  readonly typesError = signal<string | null>(null);

  // --- Entrada ---------------------------------------------------------------------
  readonly token = signal('');
  readonly scanning = signal(false);
  readonly selectedTypeId = signal<string | null>(null);
  readonly adults = signal(1);
  readonly children = signal(0);
  readonly isSubmitting = signal(false);
  readonly checkInError = signal<string | null>(null);
  readonly lastCheckIn = signal<CheckInResult | null>(null);
  private counterTableId: string | null = null;

  readonly selectedType = computed(() => this.activeTypes().find((type) => type.id === this.selectedTypeId()) ?? null);
  readonly total = computed(() => {
    const type = this.selectedType();
    return type ? type.adultPrice * this.adults() + type.childPrice * this.children() : 0;
  });
  readonly canSubmit = computed(
    () => !!this.token().trim() && !!this.selectedType() && this.adults() + this.children() > 0 && !this.isSubmitting()
  );
  readonly maxPeople = MAX_PEOPLE;
  // Diz ao atendente o que falta para liberar o "Confirmar entrada".
  readonly missingStep = computed(() => {
    if (this.isSubmitting()) {
      return null;
    }
    if (!this.token().trim()) {
      return 'Leia ou digite o código do cartão.';
    }
    if (!this.selectedType()) {
      return 'Escolha o tipo de rodízio.';
    }
    if (this.adults() + this.children() === 0) {
      return 'Informe pelo menos uma pessoa.';
    }
    return null;
  });

  // --- Cadastro de tipos -----------------------------------------------------------
  readonly typeForm = signal<TypeForm | null>(null);
  readonly isSavingType = signal(false);
  readonly typeFormError = signal<string | null>(null);
  readonly typeSuccess = signal<string | null>(null);

  ngOnInit(): void {
    this.passesService.refreshEnabled();
    this.loadTypes();
  }

  ngAfterViewInit(): void {
    this.focusToken();
  }

  setTab(tab: RodizioTab): void {
    this.activeTab.set(tab);
    if (tab === 'entrada') {
      this.focusToken();
    }
  }

  loadTypes(): void {
    this.isLoadingTypes.set(true);
    this.typesError.set(null);
    this.rodizioService.list(false).subscribe({
      next: (types) => {
        this.isLoadingTypes.set(false);
        this.types.set(types);
        // Um tipo só: já vem escolhido.
        const active = types.filter((type) => type.active);
        if (!active.some((type) => type.id === this.selectedTypeId())) {
          this.selectedTypeId.set(active.length === 1 ? active[0].id : null);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.isLoadingTypes.set(false);
        this.typesError.set(this.resolveErrorMessage(error, 'Não foi possível carregar os tipos de rodízio.'));
      }
    });
  }

  // --- Entrada ---------------------------------------------------------------------
  onTokenInput(value: string): void {
    this.token.set(value.toUpperCase());
  }

  clearToken(): void {
    this.token.set('');
    this.focusToken();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.typeForm() && !this.isSavingType()) {
      this.closeTypeForm();
    }
  }

  onScanned(value: string): void {
    this.scanning.set(false);
    this.token.set(value.toUpperCase());
  }

  // Leitor USB "digita" o código e aperta Enter: não envia ainda — falta tipo/pessoas.
  onTokenEnter(event: Event): void {
    event.preventDefault();
    if (this.canSubmit()) {
      this.submitCheckIn();
    }
  }

  changeAdults(delta: number): void {
    this.adults.update((value) => Math.min(MAX_PEOPLE, Math.max(0, value + delta)));
  }

  changeChildren(delta: number): void {
    this.children.update((value) => Math.min(MAX_PEOPLE, Math.max(0, value + delta)));
  }

  submitCheckIn(): void {
    const type = this.selectedType();
    if (!type || !this.canSubmit()) {
      return;
    }
    const adults = this.adults();
    const children = this.children();
    const total = this.total();

    this.isSubmitting.set(true);
    this.checkInError.set(null);
    this.resolveCounterTableId()
      .pipe(
        switchMap((tableId) =>
          this.staffOrderService.checkInRodizio(tableId, {
            token: this.token().trim(),
            rodizioTypeId: type.id,
            adults,
            children
          })
        )
      )
      .subscribe({
        next: (response) => {
          this.isSubmitting.set(false);
          this.lastCheckIn.set({
            passNumber: response.consumptionPassNumber,
            token: response.consumptionPassToken ?? this.token().trim(),
            typeName: type.name,
            people: this.describePeople(adults, children),
            total
          });
          this.nextCheckIn();
        },
        error: (error: HttpErrorResponse) => {
          this.isSubmitting.set(false);
          this.checkInError.set(this.resolveErrorMessage(error, 'Não foi possível registrar a entrada.'));
          this.focusToken();
        }
      });
  }

  // Limpa cartão e pessoas para o próximo grupo; mantém o tipo escolhido (normalmente é o mesmo).
  nextCheckIn(): void {
    this.token.set('');
    this.adults.set(1);
    this.children.set(0);
    this.checkInError.set(null);
    this.focusToken();
  }

  describePeople(adults: number, children: number): string {
    const parts: string[] = [];
    if (adults > 0) {
      parts.push(`${adults} ${adults === 1 ? 'adulto' : 'adultos'}`);
    }
    if (children > 0) {
      parts.push(`${children} ${children === 1 ? 'criança' : 'crianças'}`);
    }
    return parts.join(' e ');
  }

  // --- Cadastro de tipos -----------------------------------------------------------
  openNewType(): void {
    const nextOrder = this.types().reduce((max, type) => Math.max(max, type.displayOrder), 0) + 1;
    this.typeFormError.set(null);
    this.typeForm.set({ id: null, name: '', description: '', adultPrice: null, childPrice: 0, displayOrder: nextOrder, active: true });
  }

  openEditType(type: RodizioTypeResponse): void {
    this.typeFormError.set(null);
    this.typeForm.set({
      id: type.id,
      name: type.name,
      description: type.description ?? '',
      adultPrice: type.adultPrice,
      childPrice: type.childPrice,
      displayOrder: type.displayOrder,
      active: type.active
    });
  }

  closeTypeForm(): void {
    this.typeForm.set(null);
  }

  updateTypeForm<K extends keyof TypeForm>(key: K, value: TypeForm[K]): void {
    this.typeForm.update((form) => (form ? { ...form, [key]: value } : form));
  }

  saveType(): void {
    const form = this.typeForm();
    if (!form || this.isSavingType()) {
      return;
    }
    if (!form.name.trim()) {
      this.typeFormError.set('Informe o nome do rodízio.');
      return;
    }
    if (form.adultPrice == null || form.adultPrice < 0) {
      this.typeFormError.set('Informe o preço por adulto.');
      return;
    }
    const request: SaveRodizioTypeRequest = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      adultPrice: Number(form.adultPrice),
      childPrice: Number(form.childPrice ?? 0),
      active: form.active,
      displayOrder: Number(form.displayOrder) || 0
    };
    this.isSavingType.set(true);
    this.typeFormError.set(null);
    const request$ = form.id ? this.rodizioService.update(form.id, request) : this.rodizioService.create(request);
    request$.subscribe({
      next: (saved) => {
        this.isSavingType.set(false);
        this.typeForm.set(null);
        this.flashTypeSuccess(form.id ? `"${saved.name}" atualizado.` : `"${saved.name}" cadastrado.`);
        this.loadTypes();
      },
      error: (error: HttpErrorResponse) => {
        this.isSavingType.set(false);
        this.typeFormError.set(this.resolveErrorMessage(error, 'Não foi possível salvar o tipo de rodízio.'));
      }
    });
  }

  toggleActive(type: RodizioTypeResponse): void {
    const request: SaveRodizioTypeRequest = {
      name: type.name,
      description: type.description ?? null,
      adultPrice: type.adultPrice,
      childPrice: type.childPrice,
      active: !type.active,
      displayOrder: type.displayOrder
    };
    this.rodizioService.update(type.id, request).subscribe({
      next: (saved) => {
        this.flashTypeSuccess(`"${saved.name}" ${saved.active ? 'ativado' : 'desativado'}.`);
        this.loadTypes();
      },
      error: (error: HttpErrorResponse) => this.typesError.set(this.resolveErrorMessage(error, 'Não foi possível alterar o tipo.'))
    });
  }

  deleteType(type: RodizioTypeResponse): void {
    if (!confirm(`Excluir o rodízio "${type.name}"? Os rodízios já lançados nas comandas não mudam.`)) {
      return;
    }
    this.rodizioService.delete(type.id).subscribe({
      next: () => {
        this.flashTypeSuccess(`"${type.name}" excluído.`);
        this.loadTypes();
      },
      error: (error: HttpErrorResponse) => this.typesError.set(this.resolveErrorMessage(error, 'Não foi possível excluir o tipo.'))
    });
  }

  formatCurrency(value: number | null | undefined): string {
    return this.currencyFormatter.format(value ?? 0);
  }

  // -------------------------------------------------------------------------------
  // Mesa virtual do Balcão (criada sob demanda pela API) — o grupo ainda não sentou.
  private resolveCounterTableId(): Observable<string> {
    if (this.counterTableId) {
      return of(this.counterTableId);
    }
    return this.tablesService.getCounter().pipe(
      map((counter) => {
        this.counterTableId = counter.id;
        return counter.id;
      })
    );
  }

  private flashTypeSuccess(message: string): void {
    this.typeSuccess.set(message);
    autoDismiss(this.typeSuccess, null);
  }

  private focusToken(): void {
    setTimeout(() => this.tokenInput?.nativeElement.focus());
  }

  private resolveErrorMessage(error: HttpErrorResponse, fallback: string): string {
    const body = error.error as ApiErrorResponse | undefined;
    return body?.mensagem || body?.mensagemErro || body?.titulo || fallback;
  }
}
