import { AfterViewInit, ChangeDetectorRef, Component, EventEmitter, Inject, Input, OnDestroy, OnInit, Optional, Output, QueryList, ViewChild, ViewChildren, ViewContainerRef } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatStepper } from '@angular/material/stepper';
import { Router, ActivatedRoute } from '@angular/router';
import { IPageStructure } from 'app/shared/models/pageStructure';
import { GeneratedSimpleFormComponent } from '../generated-simple-form/generated-simple-form.component';
import { FormSpaceBuildService } from 'app/shared/services/form-space-build.service';
import { TranslocoService } from '@ngneat/transloco';
import { Location } from '@angular/common';
import { RegistroDoFormularioService } from 'app/modules/registro-do-formulario/shared/registro-do-formulario.service';
import { FormularioService } from 'app/modules/formulario/shared/formulario.service';
import { firstValueFrom } from 'rxjs';


export interface ICreateSpace {
  resourceForm: any,
  className: string,
  target: any,
  value: IPageStructure,
  dataToCreatePage: IPageStructure,
  getDataFromAPIFunction: () => void,
}

export interface ICreateSpaceStepper {
  name: string,
  component: ICreateSpace
  type?: string,
  fields?: string[]
}

@Component({
  selector: 'app-form-space-build',
  templateUrl: './form-space-build.component.html',
  styleUrls: ['./form-space-build.component.scss']
})
export class FormSpaceBuildComponent
  implements AfterViewInit, OnDestroy {
  /**
   * FormGroup que armazena os dados do formuário. Todas os dados vão diretamente para ele, para assim ir para as APIs.
   */
  @Input() resourceForm: FormGroup;
  /**
   * Output que indica quando o formulário terminou de ser criado.
   * Exemplo: false.
   */
  @Output() formIsReady = new EventEmitter<boolean>();
  // resourceForm: FormGroup;
  /**
   * Formulário usará o localStorage para armazenar valores que estão sendo preenchidos.
   * @example true
   */
  @Input() storeInLocalStorage: boolean = true;
  /**
   * Dados contidos no JSON que orienta a criação da página
   */
  @Input() dataToCreatePage: IPageStructure;
  /**
   * Função que informa e envia para API os dados para criação ou edição do item.
   */
  @Input() submitFormFunction: () => void;
  /**
   * Função que informa para API remover o item está sendo editando. 
   */
  @Input() deleteFormFunction: () => void;
  /**
   * Função responsável para retornar a pagina anterior
   */
  @Input() returnFormFunction: () => void;
  /**
   * Situação atual do formuário, sendo ele estando no modo de edita ou criar um novo item.
   * @example "edit" ou "new"
   */
  @Input() currentFormAction: string;
  /**
 * Informa quais são os passos e nome de cada passo do formulário.
 * @example "['endereco', 'valores', 'forma de pagamento']"
 */
  formStepperStructure: ICreateSpaceStepper[] = [];
  /**
   * Nome da classe na qual o formulário pertence.
   * @example "Produtos"
   */
  @Input() className: string;
  /**
   * Configurações adicionais (ainda não é usado)
   */
  // @Input() config;

  dataToCreatePageSteps: IPageStructure[] = [];

  private popStateListener: (event: PopStateEvent) => void;

  isLoading: boolean = true;

  @ViewChildren('placeToRender', { read: ViewContainerRef }) target!: QueryList<ViewContainerRef>;
  @ViewChild('stepper') stepper!: MatStepper;
  respostasRespondidas: any[] = [];
  public initialStepIndex: number = 0;
  isStepperReady = false;
  stepEmEdicao: Record<number, boolean> = {};
  private isRenderingStep: boolean = false;
  currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
  tenantConnection = JSON.parse(localStorage.getItem('tenantConnection') || '{}');

  constructor(
    public formSpaceBuild: FormSpaceBuildService,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    protected route: ActivatedRoute,
    protected translocoService: TranslocoService,
    private location: Location,
    private cdr: ChangeDetectorRef,
    protected registroDoFormularioService: RegistroDoFormularioService,

    @Optional() private matDialogComponentRef: MatDialogRef<GeneratedSimpleFormComponent>,
    @Optional() @Inject(MAT_DIALOG_DATA) public data?: any,
  ) { }

  ngAfterViewInit(): void {
    this.stayOnPageInCaseOfDialog();
    if (this.data) {
      this.setDialogData();
    }
    this.checkTypeOfForm();

    this.buscarRespostasRespondidas();

    // Hook adicional para tentar navegar quando o stepper estiver disponível
    setTimeout(() => {
      this.verificarStepperENavegar();
    }, 1000);
  }

  private verificarStepperENavegar() {
    if (this.stepper && this.initialStepIndex > 0) {
      this.tentarNavegarStepper();
    }
  }

  private buscarRespostasRespondidas() {
    let usuarioID = this.currentUser?.id;
    const itemFormularioIDs = this.dataToCreatePage?.attributes
      ?.map(attr => attr.itemid)
      ?.filter(id => !!id);

    const idcontato = this.route.snapshot.params['idcontato'];
    if (idcontato && idcontato !== 'undefined' && idcontato !== 'null') {
      usuarioID = idcontato;
    }

    if (!usuarioID || !this.tenantConnection || !itemFormularioIDs?.length) {
      this.respostasRespondidas = [];
      setTimeout(() => {
        this.definirStepInicial();
      }, 600);
      return;
    }
    this.respostasRespondidas = [];

    const requests = itemFormularioIDs.map((itemFormularioID: any) =>
      this.registroDoFormularioService.getByUsuarioAndItemFormulario(usuarioID, itemFormularioID, this.tenantConnection)
    );

    import('rxjs').then(rxjs => {
      rxjs.forkJoin(requests).subscribe({
        next: (respostasArray: any[][]) => {
          const respondidosPorItem: Record<string, boolean> = {};
          respostasArray.forEach((respostas, idx) => {
            if (respostas && respostas.length) {
              this.respostasRespondidas.push(...respostas);
              respondidosPorItem[itemFormularioIDs[idx]] = true;
            }
          });

          this.aplicarRespostasAoFormulario();

          setTimeout(() => {
            this.definirStepInicial();
          }, 500);

          this.isStepperReady = false;
          this.cdr.detectChanges();

          Promise.resolve().then(() => {
            this.isStepperReady = true;
            this.cdr.detectChanges();
            setTimeout(() => {
              if (this.stepper && this.stepper.selectedIndex !== this.initialStepIndex) {
                this.tentarNavegarStepper();
              }
            }, 200);
          });
        },
        error: (err) => {
          console.error('Erro ao buscar respostas respondidas:', err);
        }
      });
    });
  }

  private aplicarRespostasAoFormulario() {
    if (!this.respostasRespondidas || this.respostasRespondidas.length === 0) {
      return;
    }
    const valoresParaFormulario: any = {};

    this.respostasRespondidas.forEach((resposta: any) => {
      const atributo = this.dataToCreatePage.attributes.find(attr =>
        attr.itemid === resposta.itemDoFormulario
      );

      if (atributo && atributo.name) {
        const valorResposta = resposta.detalhesDoRegistro;

        if (Array.isArray(valorResposta) && valorResposta.length === 1) {
          valoresParaFormulario[atributo.name] = valorResposta[0];
        } else {
          valoresParaFormulario[atributo.name] = valorResposta;
        }
      }
    });

    if (Object.keys(valoresParaFormulario).length > 0) {
      this.resourceForm.patchValue(valoresParaFormulario);
    }
  }

  isCampoJaRespondido(itemid: any): boolean {
    if (!this.respostasRespondidas || !itemid) {
      return false;
    }

    const jaRespondido = this.respostasRespondidas.some((resposta: any) =>
      String(resposta.itemDoFormulario) === String(itemid)
    );

    return jaRespondido;
  }

  getRespostaDoCampo(itemid: any): any {
    if (!this.respostasRespondidas || !itemid) return null;

    const resposta = this.respostasRespondidas.find((resposta: any) =>
      String(resposta.itemDoFormulario) === String(itemid)
    );

    return resposta ? resposta.detalhesDoRegistro : null;
  }

  isStepJaRespondido(stepIndex: number): boolean {
    const pagina = this.formStepperStructure[stepIndex];
    if (!pagina?.fields) return false;

    return pagina.fields.every((field: any) => {
      const attr = this.getFieldAttribute(field);
      return attr && this.isCampoJaRespondido(attr.itemid);
    });
  }

  getFieldAttribute(fieldName: string): any {
    return this.dataToCreatePage.attributes.find(attr => attr.name === fieldName);
  }

  formatResposta(resposta: any): string {
    if (!resposta) return '';

    if (Array.isArray(resposta)) {
      if (resposta.length === 1) {
        return String(resposta[0]);
      }
      return resposta.join(', ');
    }

    return String(resposta);
  }

  editarStepNovamente(stepIndex: number): void {
    this.stepEmEdicao[stepIndex] = true;

    const pagina = this.formStepperStructure[stepIndex];
    if (pagina?.fields?.length) {
      pagina.fields.forEach((field: any) => {
        const attr = this.getFieldAttribute(field);
        if (attr) {
          this.respostasRespondidas = this.respostasRespondidas?.filter(
            (r: any) => String(r.itemDoFormulario) !== String(attr.itemid)
          );
        }
      });
    }

    this.cdr.detectChanges();
    this.reRenderStep(stepIndex); 
  }

  async reRenderStep(stepIndex: number): Promise<void> {
    if (this.isRenderingStep) {
      return;
    }
    this.isRenderingStep = true;

    try {
      if (!this.dataToCreatePageSteps || !this.dataToCreatePageSteps[stepIndex]) {
        this.isRenderingStep = false;
        return;
      }

      const targetContainer = this.getContainerByStep(stepIndex);
      if (!targetContainer) {
        this.isRenderingStep = false;
        return;
      }
      targetContainer.clear();
      await Promise.resolve();

      const createResult = this.formSpaceBuild.createComponent({
        resourceForm: this.resourceForm,
        className: this.className,
        target: targetContainer,
        value: this.dataToCreatePageSteps[stepIndex],
        dataToCreatePage: this.dataToCreatePageSteps[stepIndex],
        getDataFromAPIFunction: () => {
          this.cdr.detectChanges();
        }
      });

      try {
        if (createResult && typeof (createResult as any).then === 'function') {
          await (createResult as any);
        } else {
          await Promise.resolve();
        }
      } catch (err) {
        console.warn('Erro', err);
      }

      this.stepper.selectedIndex = stepIndex;
      (this.stepper as any)._stateChanged?.();
      this.cdr.detectChanges();

    } finally {
      await new Promise(res => setTimeout(res, 40));
      this.isRenderingStep = false;
    }
  }

  private definirStepInicial() {
    if (!this.formStepperStructure || this.formStepperStructure.length === 0) {
      this.initialStepIndex = 0;
      return;
    }
    console.log('Respostas respondidas:', this.respostasRespondidas.length);

    if (!this.respostasRespondidas) {
      this.respostasRespondidas = [];
    }

    let primeiroStepNaoRespondido = -1;

    for (let i = 0; i < this.formStepperStructure.length; i++) {
      const stepFields = this.formStepperStructure[i].fields || [];
      const stepAttributes = this.dataToCreatePage?.attributes?.filter(attr =>
        stepFields.includes(attr.name)
      ) || [];

      if (stepAttributes.length === 0) {
        primeiroStepNaoRespondido = i;
        break;
      }

      const todosRespondidos = stepAttributes.every(attr => {
        const jaRespondido = this.respostasRespondidas.some((resposta: any) =>
          String(resposta.itemDoFormulario) === String(attr.itemid)
        );
        return jaRespondido;
      });

      if (!todosRespondidos) {
        console.log(`Step inicial ${i}`);
        primeiroStepNaoRespondido = i;
        break;
      }
    }

    if (primeiroStepNaoRespondido === -1) {
      this.initialStepIndex = Math.max(this.formStepperStructure.length - 1, 0);
      console.log(`Ultimo step ${this.initialStepIndex}`);
    } else {
      this.initialStepIndex = Math.min(primeiroStepNaoRespondido, this.formStepperStructure.length - 1);
    }

    setTimeout(() => this.tentarNavegarStepper(), 200);
    this.tentarNavegarStepper();
  }

  private tentarNavegarStepper(tentativa: number = 1) {
    const maxTentativas = 5;
    if (this.stepper && this.stepper.steps && this.stepper.steps.length > 0) {
      try {
        this.stepper.steps.forEach((s) => {
          s.completed = true;
          s.interacted = true;
        });

        this.stepper.selectedIndex = this.initialStepIndex;
        this.cdr.detectChanges();

        setTimeout(() => {
          if (this.stepper.selectedIndex === this.initialStepIndex) {
            console.log(`Navegação para step ${this.initialStepIndex}`);
          } else if (tentativa < maxTentativas) {
            setTimeout(() => this.tentarNavegarStepper(tentativa + 1), tentativa * 150);
          }
        }, 100);
      } catch (error) {
        console.error('Erro ao navegar stepper:', error);
      }
    } else if (tentativa < maxTentativas) {
      setTimeout(() => this.tentarNavegarStepper(tentativa + 1), tentativa * 150);
    }
  }

  enviarRegistrosPendentes() {
    const pendentes = JSON.parse(localStorage.getItem('registrosPendentes') || '[]');
    if (pendentes.length === 0) return;

    pendentes.forEach((registroObj) => {
      this.registroDoFormularioService.create(registroObj).subscribe({
        next: () => {
          let pendentesAtualizados = JSON.parse(localStorage.getItem('registrosPendentes') || '[]');
          pendentesAtualizados = pendentesAtualizados.filter(
            (item) => !(item.itemDoFormulario === registroObj.itemDoFormulario && item.idResposta === registroObj.idResposta)
          );
          localStorage.setItem('registrosPendentes', JSON.stringify(pendentesAtualizados));
        },
        error: (err) => {
          console.error('Erro ao reenviar registro pendente:', err);
        }
      });
    });
  }

  async checkTypeOfForm() {
    if (this.dataToCreatePage.config.isFormStepper) {
      await this.generateStepFormList();
    }
    if (!this.dataToCreatePage.config.isFormStepper) {
      this.generateSimpleFormList();
    }
  }

  /**
   * Função que irá criar cada campo de preenchimento de acordo com as variáveis da classe do formulário.
   */
  generateSimpleFormList() {
    this.dataToCreatePage = this.subFormLastAttribute(this.dataToCreatePage);
    let send: ICreateSpace = {
      resourceForm: this.resourceForm,
      className: this.className,
      target: this.target.toArray()[0],
      value: this.dataToCreatePage,
      dataToCreatePage: this.dataToCreatePage,
      getDataFromAPIFunction: this.getDataFromAPIFunction.bind(this)
    }

    let simpleForm = this.formSpaceBuild.createComponent(send);
  }

  async onStepChange(event: any) {
    const previousIndex = event.previouslySelectedIndex;
    const currentIndex = event.selectedIndex;

    console.log(`📍 Mudando do step ${previousIndex} → ${currentIndex}`);

    // Evita chamadas concorrentes
    if (this.isRenderingStep) {
      console.log('[onStepChange] render em progresso — ignorando mudança rápida');
      return;
    }

    // 1) Salva o step anterior (se aplicável) — espera terminar
    if (previousIndex !== undefined && previousIndex !== currentIndex) {
      try {
        await this.submitStepFields(previousIndex);
      } catch (err) {
        console.warn('[onStepChange] erro ao submeter step anterior', err);
      }
    }

    // 2) Limpa todos os containers não relacionados ao step atual
    await this.limparConteudoDinamico(currentIndex);

    // 3) Re-renderiza apenas o step atual e aguarda
    await this.reRenderStep(currentIndex);

    // 4) Força atualização visual
    (this.stepper as any)._stateChanged?.();
    this.cdr.detectChanges();
  }

  private async limparConteudoDinamico(stepIndex: number): Promise<void> {
    // evita concorrência
    if (!this.target || this.target.length === 0) return;
    const containers = this.target.toArray();

    // Limpa todos os containers que NÃO são o atual (faz de forma síncrona)
    containers.forEach((vc, idx) => {
      if (idx !== stepIndex) {
        try {
          vc.clear();
        } catch (err) {
          console.warn('[limparConteudoDinamico] erro ao limpar container', idx, err);
        }
      }
    });

    // Pequena espera microtask para garantir que Angular processe a limpeza
    await Promise.resolve();
  }

  private getContainerByStep(stepIndex: number): ViewContainerRef | null {
    const containers = this.target?.toArray() || [];
    // tenta achar pelo atributo dataStep se existir
    const found = containers.find(vc => {
      try {
        const el = (vc as any).element?.nativeElement;
        if (!el) return false;
        const ds = el.getAttribute('dataStep');
        return ds !== null && String(ds) === String(stepIndex);
      } catch { return false; }
    });
    return found ?? containers[stepIndex] ?? null;
  }

  async submitStepFields(stepIndex: number) {
    console.log(`[submitStepFields] Submetendo campos do step ${stepIndex}`);
    const stepFields = this.formStepperStructure[stepIndex]?.fields || [];
    const formValue = this.resourceForm.value;
    const idResposta = formValue.id;
    const idformulario = this.route.snapshot.params['id'];
    const idcontato = this.route.snapshot.params['idcontato'] || null;
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const usuarioId = currentUser?.id || null;

    let irParaProximaSessao = false;
    let proximaSessao: string | null = null;

    for (const key of stepFields) {
      if (key === 'id' || key === 'updatedAt') continue;

      let registro = formValue[key];
      if (
        registro === undefined ||
        registro === null ||
        (Array.isArray(registro) && registro.length === 0) ||
        (typeof registro === 'string' && registro.trim() === '')
      ) {
        continue;
      }

      // normaliza para array de strings
      if (!Array.isArray(registro)) registro = [registro];
      if (registro.length && typeof registro[0] === 'object' && 'pt' in registro[0]) {
        registro = registro.map((r: any) => r.pt);
      }

      const atributo = this.dataToCreatePage.attributes.find((a: any) => a.name === key);
      if (!atributo) continue;
      const itemDoFormularioId = atributo.itemid;
      const usuarioParaVerificar = idcontato || usuarioId;

      // --- checa navegação por múltipla escolha ---
      if (atributo.type === 'multiplaescolha' && Array.isArray(atributo.optionList)) {
        const alternativasSelecionadas = atributo.optionList.filter((alt: any) =>
          registro.includes(alt.id) || registro.includes(alt.value)
        );
        const alternativaIrParaProxima = alternativasSelecionadas.find((alt: any) => alt.irParaProximaSessao === true);
        if (alternativaIrParaProxima) {
          irParaProximaSessao = true;
          proximaSessao = alternativaIrParaProxima.proximaSessao || null;
        }
      }

      for (const valorIndividual of registro) {
        console.log('[submitStepFields] Processando valor individual', { key, valorIndividual });

        let respostaExistenteRemota: any[] = [];
        try {
          respostaExistenteRemota = await firstValueFrom(
            this.registroDoFormularioService.getByUsuarioAndItemFormulario(usuarioParaVerificar, Number(itemDoFormularioId), JSON.parse(localStorage.getItem('tenantConnection') || '{}'))
          );
          console.log('🔍 Resposta existente remota encontrada:', respostaExistenteRemota);

          // 🔒 Garante que só registros do item atual fiquem
          if (Array.isArray(respostaExistenteRemota)) {
            respostaExistenteRemota = respostaExistenteRemota.filter(
              (r: any) =>
                String(r.itemDoFormulario) === String(itemDoFormularioId) &&
                String((r.usuarioID ?? r.usuario)) === String(usuarioParaVerificar)
            );
          }

        } catch (err) {
          console.warn('⚠️ Erro ao buscar registros existentes:', err);
        }

        const respostaExistenteLocal = this.respostasRespondidas?.find((r: any) =>
          String(r.itemDoFormulario) === String(itemDoFormularioId) &&
          String((r.usuarioID ?? r.usuario)) === String(usuarioParaVerificar)
        );

        const respostaExistente =
          (respostaExistenteRemota?.length ? respostaExistenteRemota[0] : respostaExistenteLocal) || null;
        console.log('🧩 Verificação existência:', {
          itemDoFormularioId,
          usuarioParaVerificar,
          respostaExistenteRemota,
          respostaExistenteLocal
        });

        const registroObj = {
          idResposta,
          usuario: idcontato || usuarioId,
          itemDoFormulario: itemDoFormularioId,
          detalhesDoRegistro: valorIndividual,
          formulario: idformulario,
          dataDeRegistro: new Date().toISOString().split('T')[0],
          registroByLink: idcontato ? 'true' : 'false',
        };

        // --- CREATE ou UPDATE ---
        try {
          if (!respostaExistente) {
            console.log('📤 Criando novo registro', registroObj);
            const created = await firstValueFrom(this.registroDoFormularioService.create(registroObj));
            this.respostasRespondidas = [...(this.respostasRespondidas || []), created];
            console.log('✅ Registro criado com sucesso', created);
          } else {
            const idParaDeletar = respostaExistente.id ?? respostaExistente._id ?? respostaExistente.ID;
            console.log('🗑️ Atualizando registro existente', idParaDeletar);
            await firstValueFrom(this.registroDoFormularioService.delete(idParaDeletar));
            const created = await firstValueFrom(this.registroDoFormularioService.create(registroObj));
            const idx = this.respostasRespondidas.findIndex((r: any) =>
              String(r.itemDoFormulario) === String(itemDoFormularioId)
            );
            if (idx !== -1) this.respostasRespondidas[idx] = created;
            else this.respostasRespondidas.push(created);
            console.log('✅ Registro atualizado com sucesso', created);
          }
        } catch (err) {
          console.error('❌ Erro ao salvar registro', err);
        }
      }
    }

    if (irParaProximaSessao && proximaSessao) {
      const urlTree = this.router.createUrlTree(['../', { session: proximaSessao }], {
        relativeTo: this.activatedRoute,
      });
      this.router.navigateByUrl(urlTree);
      return;
    }

    console.log(`[submitStepFields] ✅ Finalizado envio do step ${stepIndex}`);
  }

  async generateStepFormList() {
    this.formStepperStructure = [];
    this.buildStepperStructure();
    this.buildDataToCreatePageSteps();

    setTimeout(() => {
      this.dataToCreatePageSteps.forEach((data, index) => {
        data = this.subFormLastAttribute(data);
        let send: ICreateSpace = {
          resourceForm: this.resourceForm,
          className: this.className,
          target: this.target.toArray()[index],
          value: data,
          dataToCreatePage: data,
          getDataFromAPIFunction: () => {
            if (index === this.dataToCreatePageSteps.length - 1) {
              this.isLoading = false;
              this.formIsReady.emit(true);

              // Define o step inicial após construir todos os components
              setTimeout(() => {
                console.log('🏗️ Todos os components construídos, definindo step inicial...');
                this.definirStepInicial();
              }, 300);
            }
          }
        }
      });
    });
  }

  getDataFromAPIFunction() {
    this.isLoading = false;
    this.formIsReady.emit(true);
    if (this.currentFormAction === "edit" && this.data && this.data.itemToEdit) {
      this.resourceForm.patchValue(this.data.itemToEdit);
    }
  }

  stayOnPageInCaseOfDialog() {
    // Adiciona um estado ao histórico quando o diálogo abre
    history.pushState({ dialogOpen: true }, '', this.location.path());

    // Listener para o evento popstate (back/forward do navegador)
    this.popStateListener = (event: PopStateEvent) => {
      if (event.state?.dialogOpen) {
        if (this.matDialogComponentRef) {
          this.matDialogComponentRef.close();
        }
        this.location.back(); // Remove o estado adicionado
      }
    };

    window.addEventListener('popstate', this.popStateListener);
  }

  ngOnDestroy(): void {
    window.removeEventListener('popstate', this.popStateListener);
  }
  /**
   * Caso esse formuário for aberto como dialog, ele fechará. Se não ele irá para pagina anterior.
   */
  return() {
    if (this.matDialogComponentRef) {

      this.matDialogComponentRef.close();

    } else {
      if (this.currentFormAction === "edit") {
        this.router.navigate(['../../'], { relativeTo: this.activatedRoute });
      } else if (this.currentFormAction === "new") {
        this.router.navigate(['../'], { relativeTo: this.activatedRoute });
      }
    }
  }

  isLastStep(stepper: MatStepper): boolean {
    return stepper.selectedIndex === stepper.steps.length - 1;
  }

  isFirstStep(stepper: MatStepper): boolean {
    return stepper.selectedIndex === 0;
  }

  private subFormLastAttribute(dataToCreatePage: IPageStructure): IPageStructure {
    for (let i = 0; i < dataToCreatePage.attributes.length; i++) {
      if (dataToCreatePage.attributes[i].type === "subform") {
        let attributeSubForm = dataToCreatePage.attributes[i];
        dataToCreatePage.attributes.splice(i, 1);
        dataToCreatePage.attributes.push(attributeSubForm);
      }
    }
    return dataToCreatePage;
  }

  private buildResourceForm(formBuilder: FormBuilder): FormGroup {
    return formBuilder.group({
      id: [null],
    });
  }
private setDialogData() {
    // ✅ CORREÇÃO 1: Faça uma cópia profunda (Deep Clone) dos dados recebidos
    // Isso impede que modificar o array aqui afete outros componentes ou o original
    if (this.data.dataToCreatePage) {
        this.dataToCreatePage = JSON.parse(JSON.stringify(this.data.dataToCreatePage));
    }

    this.resourceForm = this.buildResourceForm(new FormBuilder());
    this.className = this.data.className;
    this.currentFormAction = this.data.currentFormAction;
    this.deleteFormFunction = this.data.deleteFormFunction;
    this.returnFormFunction = this.data.returnFormFunction;

    // ✅ CORREÇÃO 2: Capture as referências locais (const) para garantir o contexto do Closure
    const localDataPage = this.dataToCreatePage;
    const localItemEdit = this.data.itemToEdit;
    const localResourceForm = this.resourceForm;
    const parentSubmitFunction = this.data.submitFormFunction; // A função original que veio do pai

    if (this.currentFormAction === "edit") {
        this.submitFormFunction = () => {
            // Usa as variáveis capturadas LOCALMENTE, garantindo que são desta instância
            parentSubmitFunction(localDataPage, localItemEdit, localResourceForm);
        };
    }
    
    if (this.currentFormAction === "new") {
        this.submitFormFunction = () => {
            parentSubmitFunction(localDataPage, localResourceForm);
        };
    }
}


  private buildDataToCreatePageSteps() {
    const sessionParam = this.route.snapshot.params['session'];
    let attributes = this.dataToCreatePage.attributes;
    if (sessionParam) {
      // Filtra por session (ID da sessão) em vez de session
      attributes = attributes.filter(attr => String(attr.session) === String(sessionParam));
      this.dataToCreatePage.attributes = attributes;
    }

    this.dataToCreatePageSteps = [];
    this.dataToCreatePage.config.steps.forEach((step, index) => {
      const stepAttributes = attributes.filter(attribute => attribute.step === step);
      if (stepAttributes.length > 0) { // Só adiciona se houver atributos para o step
        this.dataToCreatePageSteps.push({
          config: this.dataToCreatePage.config,
          attributes: stepAttributes
        });
      }
    });
  }

  private buildStepperStructure() {
    this.formStepperStructure = [];
    const sessionParam = this.route.snapshot.params['session'];
    let attributes = this.dataToCreatePage.attributes;
    if (sessionParam) {
      attributes = attributes.filter(attr => String(attr.session) === String(sessionParam));
      // Atualiza o array principal para conter só os atributos da sessão
      this.dataToCreatePage.attributes = attributes;
    }

    this.dataToCreatePage.config.steps.forEach(step => {
      const fields = attributes
        .filter(attribute => attribute.step === step)
        .map(attribute => attribute.name);

      this.formStepperStructure.push({
        name: step,
        component: {
          resourceForm: this.resourceForm,
          className: this.className,
          target: this.target,
          value: this.dataToCreatePage,
          dataToCreatePage: this.dataToCreatePage,
          getDataFromAPIFunction: () => { this.isLoading = false; this.formIsReady.emit(true) }
        },
        type: "step",
        fields
      });
    });
    // Filtra para manter apenas os steps que possuem pelo menos um atributo com o session igual ao sessionParam (se houver)
    if (sessionParam) {
      this.formStepperStructure = this.formStepperStructure.filter(step =>
        step.fields.some(field =>
          this.dataToCreatePage.attributes.find(attr => attr.name === field && String(attr.session) === String(sessionParam))
        )
      );
    }
  }

} 