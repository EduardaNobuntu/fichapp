import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { FormularioService } from 'app/modules/formulario/shared/formulario.service';
import { SharedModule } from 'app/shared/shared.module';
import { Subject } from 'rxjs';
import { AfterViewInit, Component, Injector, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { TenantService } from 'app/core/tenant/tenant.service';
import { AuthService } from 'app/core/auth/auth.service';
import { HttpClient } from '@angular/common/http';
import { GeneratedFormFactoryService } from 'app/shared/services/generated-form-factory.service';
import { FormGeneratorService } from 'app/shared/services/form-generator.service';
import { debounceTime, takeUntil } from 'rxjs';
import { BaseResourceFormComponent } from 'app/shared/components/form/form.component';
import { Resposta } from '../shared/forms-dinamic.model';
import { RegistroDoFormulario } from 'app/modules/registro-do-formulario/shared/registro-do-formulario.model';
import { RegistroDoFormularioService } from 'app/modules/registro-do-formulario/shared/registro-do-formulario.service';
import { LocalStorageService } from 'app/shared/services/local-storage.service';
import { FormGroup, FormsModule } from '@angular/forms';
import { ChangeDetectorRef } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from 'environments/environment';
import { NavigationHistoryService } from 'app/shared/services/navegation-history.service';


@Component({
  selector: 'app-forms-dinamic-list',
  standalone: true,
  imports: [FormsModule, CommonModule, SharedModule, MatIconModule],
  templateUrl: './forms-dinamic-list.component.html',
  styleUrl: './forms-dinamic-list.component.scss'
})
export class FormsDinamicListComponent extends BaseResourceFormComponent<Resposta> implements OnInit, OnDestroy {

  formularios: any[] = [];
  formID: number;
  formDinamic: FormGroup;
  registroDoFormulario: RegistroDoFormulario = new RegistroDoFormulario();
  sessoesDoFormulario: any[];
  isFormSession: boolean;
  formName: string;
  jsonData: any;
  iconCache: Map<string, string> = new Map(); // Cache para ícones carregados
  @ViewChild('placeToRender', { read: ViewContainerRef }) target!: ViewContainerRef;



  constructor(
    protected formularioService: FormularioService,
    protected router: Router,
    protected injector: Injector,
    private formGeneratorService: FormGeneratorService,
    private generatedFormFactoryService: GeneratedFormFactoryService,
    protected registroDoFormularioService: RegistroDoFormularioService,
    private cdr: ChangeDetectorRef,
    protected http: HttpClient,
    private tenantService: TenantService,
    private authService: AuthService,
          navigationHistoryService: NavigationHistoryService
    
  ) {
    super(injector, new Resposta(), registroDoFormularioService, Resposta.fromJson, navigationHistoryService);
    this.buildResourceForm();
  }

  ngOnInit(): void {
    // Tenta salvar tenantId e userSession no localStorage automaticamente
    const currentTenant = this.tenantService.currentTenant;
    if (currentTenant && currentTenant.databaseCredential && currentTenant.databaseCredential.id) {
      localStorage.setItem('tenantId', currentTenant.databaseCredential.id.toString());
    }
    const currentUser = this.authService.currentUser;
    if (currentUser && currentUser.UID) {
      localStorage.setItem('userSession', currentUser.UID);
    }
    this.getAll();
  }

  getAll() {
    // Pegue o tenantId e userSession do localStorage, cookies ou outro local conforme sua lógica de autenticação
    const tenantId = localStorage.getItem('tenantId') || '';
    const userSession = localStorage.getItem('userSession') || '';

    if (!tenantId || !userSession) {
      console.error('Tenant ID ou User Session não definidos!');
      return;
    }

    this.formularioService.getAllWithHeaders(tenantId, userSession)
      .subscribe({
        next: (formularios) => {
          console.log('Forms:', formularios);
          this.formularios = [];
          const formulariosCompletos: any[] = [];
          let carregados = 0;

          if (formularios.length === 0) {
            localStorage.setItem('formulariosOffline', JSON.stringify([]));
            localStorage.setItem('formulariosJsonOffline', JSON.stringify([]));
            return;
          }

          formularios.forEach(formulario => {
            const form = {
              id: formulario.id,
              nome: formulario.nome,
              descricao: formulario.descricao,
              ativo: formulario.ativo,
              dataHoraInicio: formulario.dataHoraInicio,
              dataHoraFinal: formulario.dataHoraFinal,
              icone: formulario.icone,
            };
            
            this.formularios.push(form);

            // Sempre tenta baixar o JSON completo do formulário
            this.formularioService.exportToJson(formulario.id).subscribe({
              next: (json) => {
                formulariosCompletos.push({ id: formulario.id, json });
                carregados++;
                // Quando todos forem carregados, salva no localStorage
                if (carregados === formularios.length) {
                  localStorage.setItem('formulariosOffline', JSON.stringify(this.formularios));
                  localStorage.setItem('formulariosJsonOffline', JSON.stringify(formulariosCompletos));
                }
              },
              error: () => {
                carregados++;
                // Mesmo se der erro, tenta salvar o que conseguiu
                if (carregados === formularios.length) {
                  localStorage.setItem('formulariosOffline', JSON.stringify(this.formularios));
                  localStorage.setItem('formulariosJsonOffline', JSON.stringify(formulariosCompletos));
                }
              }
            });
          });
        },
        error: (err) => {
          console.error('Erro ao carregar os formulários:', err);
          // Se offline, tenta carregar do localStorage
          const offline = localStorage.getItem('formulariosOffline');
          if (offline) {
            this.formularios = JSON.parse(offline);
          }
        }
      });
  }

  isFormularioValido(formulario: any): boolean {
    // Se não tem dataHoraFinal, o formulário é sempre válido
    if (!formulario.dataHoraFinal) {
      return true;
    }

    // Se tem dataHoraFinal, verifica se a data atual está dentro do período
    const agora = new Date();
    const inicio = formulario.dataHoraInicio ? new Date(formulario.dataHoraInicio) : null;
    const fim = new Date(formulario.dataHoraFinal);

    // Se tem início, verifica se está dentro do período (início <= agora <= fim)
    if (inicio) {
      return agora >= inicio && agora <= fim;
    }

    // Se não tem início mas tem fim, verifica apenas se não passou do fim
    return agora <= fim;
  }

  getIconeUrl(icone: any): string | null {
    if (!icone) return null;

    // Se é uma string que parece ser um ID (só números)
    if (typeof icone === 'string' && /^\d+$/.test(icone)) {
      // Verifica cache primeiro
      if (this.iconCache.has(icone)) {
        return this.iconCache.get(icone)!;
      }

      // Carrega o ícone assincronamente
      this.loadIconeAsBlobUrl(icone);
      return null; // Retorna null temporariamente até carregar
    }

    // Se já é uma URL completa
    if (typeof icone === 'string') {
      return icone;
    }

    // Se é um objeto FieldFile
    if (icone.url) return icone.url;
    if (icone.path) return icone.path;

    // Se tem files array (MongoDB populate)
    if (icone.files && icone.files.length > 0) {
      const file = icone.files[0];
      if (file.dataBlob) {
        // Converte blob para URL
        return `data:${file.contentType || 'image/jpeg'};base64,${file.dataBlob}`;
      }
      if (file.url) return file.url;
      if (file.path) return file.path;
    }

    // Debug: mostra o que recebeu
    console.log('Estrutura do ícone não reconhecida:', icone);
    return null;
  }

  async loadIconeAsBlobUrl(iconeId: string): Promise<void> {
    if (!iconeId || !/^\d+$/.test(iconeId)) {
      return;
    }

    try {
      try {
        const fieldFileResponse: any = await firstValueFrom(
          this.http.get(`${environment.backendUrl}/api/field-file/files/${iconeId}`)
        );
        if (fieldFileResponse.files && fieldFileResponse.files.length > 0) {
          const file = fieldFileResponse.files[0];
          const blobUrl = this.createBlobFromFileData(file);
          if (blobUrl) {
            this.iconCache.set(iconeId, blobUrl);
            this.cdr.detectChanges(); // Força atualização da view
            return;
          }
        }
      } catch (filesError) {
        console.error('Erro na rota /files:', filesError);
      }

      try {
        const basicFieldFileResponse: any = await firstValueFrom(
          this.http.get(`${environment.backendUrl}/api/field-file/${iconeId}`)
        );

        if (basicFieldFileResponse.dataBlob || basicFieldFileResponse.base64) {
          const blobUrl = this.createBlobFromFileData(basicFieldFileResponse);
          if (blobUrl) {
            this.iconCache.set(iconeId, blobUrl);
            this.cdr.detectChanges();
            return;
          }
        }
      } catch (basicError) {
        console.error('Erro ao buscar FieldFile básico:', basicError);
      }

    } catch (error) {
      console.error('Erro geral ao carregar dados do ícone:', error);
    }
  }

  private createBlobFromFileData(file: any): string | null {
    const imageData = file.base64 || file.dataBlob;

    if (!imageData) {
      return null;
    }

    try {
      let blob: Blob;

      if (file.base64 && typeof file.base64 === 'string') {
        let base64Data = file.base64;
        if (base64Data.includes(',')) {
          base64Data = base64Data.split(',')[1];
        }

        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: `image/${file.extension || 'png'}` });
      }
      else if (file.dataBlob && typeof file.dataBlob === 'string') {
        let base64Data = file.dataBlob;
        if (base64Data.includes(',')) {
          base64Data = base64Data.split(',')[1];
        }

        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: `image/${file.extension || 'png'}` });
      }
      else if (Array.isArray(file.dataBlob)) {
        const byteArray = new Uint8Array(file.dataBlob);
        blob = new Blob([byteArray], { type: `image/${file.extension || 'png'}` });
      }
      else {
        return null;
      }

      return URL.createObjectURL(blob);
    } catch (error) {
      console.error('Erro ao criar blob do arquivo:', error);
      return null;
    }
  }

  async openForm(id: number) {
    try {
      if (navigator.onLine) {
        // Busca as sessões do formulário para obter a primeira
        const formularioJson = await firstValueFrom(
          this.formularioService.exportToJson(id)
        );

        // Verifica se há sessões (steps) configurados
        if (formularioJson?.config?.steps && formularioJson.config.steps.length > 0) {
          const primeiraSessao = formularioJson.config.steps[0];
          console.log(`Navegando para formulário ${id} com primeira sessão: ${primeiraSessao}`);
          // Usa path parameter /:session conforme definido nas rotas
          this.router.navigate([`formsdinamic/${id}/resp/${encodeURIComponent(primeiraSessao)}`]);
        } else {
          // Se não há sessões configuradas, navega normalmente
          this.router.navigate([`formsdinamic/${id}/resp`]);
        }
      } else {
        // Salva o id selecionado para a próxima tela buscar do localStorage
        localStorage.setItem('formularioSelecionadoOffline', id.toString());
        this.router.navigate([`formsdinamic/${id}/resp`]);
      }
    } catch (error) {
      console.error('Erro ao buscar sessões do formulário:', error);
      // Em caso de erro, navega normalmente
      this.router.navigate([`formsdinamic/${id}/resp`]);
    }
  }


  openSessions(formId: number) {
    if (navigator.onLine) {
      this.router.navigate([`formsdinamic/${formId}/session`]);
    } else {
      // Salva o id selecionado para a próxima tela buscar do localStorage
      localStorage.setItem('formularioSelecionadoOffline', formId.toString());
      this.router.navigate([`formsdinamic/${formId}/session`]);
    }
  }

  openRecords(formId: number) {
    if (navigator.onLine) {
      this.router.navigate([`formsdinamic/${formId}/registros`]);
    } else {
      // Salva o id selecionado para a próxima tela buscar do localStorage
      localStorage.setItem('formularioSelecionadoOffline', formId.toString());
      this.router.navigate([`formsdinamic/${formId}/registros`]);
    }
  }

  importRecords(formId: number) {
    // Cria um input de arquivo oculto se não existir
    let fileInput = document.getElementById('importRecordsFileInput') as HTMLInputElement;
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = '.xlsx,.xls';
      fileInput.style.display = 'none';
      fileInput.id = 'importRecordsFileInput';
      document.body.appendChild(fileInput);
    }
    fileInput.onchange = async (event: any) => {
      const file = event.target.files[0];
      if (!file) return;
      const formData = new FormData();
      formData.append('file', file);
      formData.append('formId', formId.toString());
      // Adiciona campo 'formulario' para backend
      formData.append('formulario', formId.toString());
      try {
        const response = await this.http.post(
          `${environment.backendUrl}/excel/upload-records`,
          formData
        ).toPromise();
        alert('Registros importados com sucesso!');
      } catch (error) {
        console.error('Erro ao importar registros:', error);
        alert('Erro ao importar registros. Verifique o arquivo e tente novamente.');
      }
      fileInput.value = '';
    };
    fileInput.click();
  }

  transmitir(formId: number) {
    // Sua lógica de transmissão aqui
    this.router.navigate([`formsdinamic/${formId}/transmissao`]);
    console.log('Transmitindo formulário', formId);
  }

  ngOnDestroy(): void {
    this.ngUnsubscribe.next(null);
    this.ngUnsubscribe.complete();
  }

  protected buildResourceForm(): void {
    this.resourceForm = this.formBuilder.group({
      id: [null],
    });

  }

}