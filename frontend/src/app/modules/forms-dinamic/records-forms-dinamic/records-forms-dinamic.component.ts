import { AfterViewInit, Component, Injector, Input, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormularioService } from '../../formulario/shared/formulario.service';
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
import { CommonModule } from '@angular/common';
import { SharedModule } from 'app/shared/shared.module';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { NavigationHistoryService } from 'app/shared/services/navegation-history.service';


@Component({
  selector: 'app-records-forms-dinamic',
  standalone: true,
  imports: [FormsModule, CommonModule, SharedModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatExpansionModule, MatTooltipModule, MatSlideToggleModule],
  templateUrl: './records-forms-dinamic.component.html',
  styleUrl: './records-forms-dinamic.component.scss'
})
export class RecordsFormsDinamicComponent extends BaseResourceFormComponent<Resposta> implements AfterViewInit, OnDestroy, OnInit {

  formID: number;
  records: any[];
  recordsByUser: { [userId: string]: any[] } = {};
  recordsByResponse: { [response: string]: any[] } = {};
  usersList: any[] = [];
  responsesList: any[] = [];
  filteredUsersList: any[] = [];
  filteredResponsesList: any[] = [];
  filteredGroupsList: any[] = [];
  searchTerm: string = '';
  loading: boolean = false;
  hasError: boolean = false;
  errorMessage: string = '';
  groupingMode: 'user' | 'response' | 'none' = 'response';
  private routeSubscription: any;

  // Propriedades para o modal de edição
  showEditModal: boolean = false;
  selectedRecord: any = null;
  editedDetails: string = '';

  // Propriedades para o modal de edição em lote
  showBatchEditModal: boolean = false;
  selectedGroup: any = null;
  batchEditedResponse: string = '';
  @Input() registroParaEditar: any;

  constructor(
    protected injector: Injector,
    protected formularioService: FormularioService,
    private formGeneratorService: FormGeneratorService,
    private generatedFormFactoryService: RegistroDoFormularioService,
    protected registroDoFormularioService: RegistroDoFormularioService,
    private cdr: ChangeDetectorRef,
          navigationHistoryService: NavigationHistoryService
    
  ) {
    super(injector, new Resposta(), registroDoFormularioService, Resposta.fromJson, navigationHistoryService);
  }

  ngAfterViewInit(): void {
    // Se ainda não temos formID, tenta capturar novamente
    if (!this.formID) {
      this.formID = Number(this.route.snapshot.params['id']);
      console.log('FormID capturado no ngAfterViewInit:', this.formID);
    }

    // Se temos formID, busca os registros
    if (this.formID) {
      this.findRecords();
    } else {
      console.error('FormID não encontrado na rota!');
    }

    this.cdr.detectChanges();
  }


abrirModalEdicao(record: any) {
  this.registroParaEditar = record;
  this.showEditModal = true;
}

  getSimpleDetailsText(detalhes: any): string {
    if (!detalhes) {
      return 'Nenhum detalhe disponível';
    }
    
    // Se for uma string simples, retorna direto
    if (typeof detalhes === 'string') {
      return detalhes;
    }
    
    // Se for um array, concatena os valores
    if (Array.isArray(detalhes)) {
      return detalhes.join('\n');
    }
    
    // Se for um objeto, converte para texto legível sem índices
    if (typeof detalhes === 'object') {
      let text = '';
      
      Object.keys(detalhes).forEach((key) => {
        const value = detalhes[key];
        
        if (value !== null && value !== undefined && value !== '') {
          if (text) text += '\n';
          
          // Se a chave é um número (índice), apenas mostra o valor
          if (!isNaN(Number(key))) {
            text += String(value);
          } else {
            const label = this.formatLabel(key);
            
            if (typeof value === 'boolean') {
              text += `${label}: ${value ? 'Sim' : 'Não'}`;
            } else if (typeof value === 'object') {
              text += `${label}: ${JSON.stringify(value)}`;
            } else {
              text += `${label}: ${value}`;
            }
          }
        }
      });
      
      return text || 'Nenhum detalhe disponível';
    }
    
    return String(detalhes);
  }

duplicateRecord(record: any): void {
  console.log('Duplicar registro:', record);
  // Implementar lógica de duplicação
}
  getFormattedDetails(detalhes: any): {label: string, value: string}[] {
  if (!detalhes || typeof detalhes !== 'object') {
    return [];
  }
  
  const formatted: {label: string, value: string}[] = [];
  
  Object.keys(detalhes).forEach(key => {
    const value = detalhes[key];
    let formattedValue = '';
    
    if (value === null || value === undefined) {
      formattedValue = 'Não informado';
    } else if (typeof value === 'object') {
      formattedValue = JSON.stringify(value, null, 2);
    } else if (typeof value === 'boolean') {
      formattedValue = value ? 'Sim' : 'Não';
    } else {
      formattedValue = String(value);
    }
    
    formatted.push({
      label: this.formatLabel(key),
      value: formattedValue
    });
  });
  
  return formatted;
}

formatLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
}

isStructuredObject(obj: any): boolean {
  return obj && typeof obj === 'object' && !Array.isArray(obj);
}

formatSimpleValue(value: any): string {
  if (value === null || value === undefined) {
    return 'Não há detalhes disponíveis';
  }
  
  if (typeof value === 'object') {
    return JSON.stringify(value, null, 2);
  }
  
  return String(value);
}

  findRecords(): void {
    this.loading = true;
    this.hasError = false;
    this.errorMessage = '';
    
    console.log('=== INICIANDO BUSCA DE REGISTROS ===');
    console.log('FormID da rota:', this.formID, 'Tipo:', typeof this.formID);
    console.log('Route snapshot params:', this.route.snapshot.params);
    console.log('Route snapshot url:', this.route.snapshot.url);
    
    // Validar se temos um formID válido
    if (!this.formID || this.formID === 0 || isNaN(this.formID)) {
      console.error('FormID inválido:', this.formID);
      this.loading = false;
      this.hasError = true;
      this.errorMessage = 'ID do formulário inválido ou não encontrado na URL.';
      this.cdr.detectChanges();
      return;
    }
    
    this.registroDoFormularioService.getAll().subscribe({
      next: (records: RegistroDoFormulario[]) => {
        console.log('Total de registros:', records.length);
        console.log('Estrutura do primeiro registro:', records.length > 0 ? records[0] : 'Nenhum registro');
        
        this.records = records.filter(record => {
          if (!record.formulario) {
            return false;
          }
          
          let formularioId;
          if (typeof record.formulario === 'object' && record.formulario && 'id' in record.formulario) {
            formularioId = (record.formulario as any).id;
          } else {
            formularioId = record.formulario;
          }
          
          return Number(formularioId) === Number(this.formID);
        });
        
        console.log('Registros filtrados:', this.records.length);
        console.log('Registros filtrados completos:', this.records);
        
        if (this.records.length === 0) {
          console.log('Nenhum registro encontrado para este formulário.');
        } else {
          this.groupRecordsByUser();
          this.organizeRecords();
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Erro ao buscar registros:', error);
        this.loading = false;
        this.hasError = true;
        this.records = [];
        this.usersList = [];
        this.filteredUsersList = [];
        
        // Definir mensagem de erro baseada no tipo do erro
        if (error.status === 500) {
          this.errorMessage = 'Erro interno do servidor. Tente novamente em alguns minutos.';
        } else if (error.status === 404) {
          this.errorMessage = 'Serviço não encontrado. Verifique a configuração da API.';
        } else if (error.status === 0) {
          this.errorMessage = 'Não foi possível conectar ao servidor. Verifique sua conexão.';
        } else {
          this.errorMessage = 'Erro ao carregar os registros. Tente novamente.';
        }
        
        this.cdr.detectChanges();
      }
    });
  }

  groupRecordsByUser(): void {
    this.recordsByUser = {};
    this.usersList = [];

    this.records.forEach(record => {
      // Pega o ID do usuário do campo usuarioID
      const userId = record.usuarioID || 'sem_usuario';
      
      // Para o nome, tenta várias possibilidades
      let userName = 'Usuário não identificado';
      if (record.nomeUsuario) {
        userName = record.nomeUsuario;
      } else if (record.usuario_nome) {
        userName = record.usuario_nome;
      } else if (record.usuario?.nome) {
        userName = record.usuario.nome;
      } else if (record.usuario?.name) {
        userName = record.usuario.name;
      } else {
        userName = `Usuário ${userId}`;
      }
      
      console.log('Registro:', record);
      console.log('UserID encontrado:', userId);
      console.log('UserName encontrado:', userName);
      
      if (!this.recordsByUser[userId]) {
        this.recordsByUser[userId] = [];
        this.usersList.push({
          id: userId,
          nome: userName,
          records: []
        });
      }
      
      this.recordsByUser[userId].push(record);
    });

    // Atualizar a lista de usuários com os registros
    this.usersList.forEach(user => {
      user.records = this.recordsByUser[user.id];
    });

    this.filteredUsersList = [...this.usersList];
    console.log('Registros agrupados por usuário:', this.recordsByUser);
    console.log('Lista de usuários:', this.usersList);
  }

  organizeRecords(): void {
    switch (this.groupingMode) {
      case 'user':
        this.filteredGroupsList = this.filteredUsersList;
        break;
      case 'response':
        this.groupRecordsByResponse();
        this.filteredGroupsList = this.responsesList;
        break;
      case 'none':
        this.filteredGroupsList = this.records.map(record => ({
          ...record,
          records: [record]
        }));
        break;
    }
  }

  groupRecordsByResponse(): void {
    this.recordsByResponse = {};
    this.responsesList = [];

    this.records.forEach(record => {
      // Extrai texto das respostas
      const responseText = this.getSimpleDetailsText(record.detalhesDoRegistro);
      
      // Normaliza o texto para comparação
      const normalizedResponse = this.normalizeText(responseText);
      
      // Procura por grupo similar existente
      const similarGroup = this.responsesList.find(group => 
        this.areResponsesSimilar(normalizedResponse, this.normalizeText(group.response))
      );

      if (similarGroup) {
        similarGroup.records.push(record);
        this.recordsByResponse[similarGroup.response].push(record);
      } else {
        const originalResponse = responseText.trim() || 'Resposta vazia';
        this.recordsByResponse[originalResponse] = [record];
        this.responsesList.push({
          response: originalResponse,
          records: [record]
        });
      }
    });

    // Ordena grupos por número de registros (mais frequentes primeiro)
    this.responsesList.sort((a, b) => b.records.length - a.records.length);

    this.filteredResponsesList = [...this.responsesList];
    console.log('Registros agrupados por resposta:', this.recordsByResponse);
    console.log('Lista de respostas:', this.responsesList);
  }

  private normalizeText(text: string): string {
    if (!text) return '';
    
    return text
      .toLowerCase()
      .trim()
      // Remove acentos
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      // Remove pontuação extra
      .replace(/[^\w\s]/g, ' ')
      // Remove espaços múltiplos
      .replace(/\s+/g, ' ')
      .trim();
  }

  private areResponsesSimilar(text1: string, text2: string): boolean {
    if (!text1 || !text2) return text1 === text2;
    
    // Se são exatamente iguais após normalização
    if (text1 === text2) return true;
    
    // Calcula similaridade por palavras comuns
    const words1 = text1.split(' ').filter(w => w.length > 2);
    const words2 = text2.split(' ').filter(w => w.length > 2);
    
    if (words1.length === 0 && words2.length === 0) return true;
    if (words1.length === 0 || words2.length === 0) return false;
    
    // Conta palavras em comum
    const commonWords = words1.filter(word => words2.includes(word));
    const similarity = (commonWords.length * 2) / (words1.length + words2.length);
    
    // Considera similar se pelo menos 70% das palavras são comuns
    return similarity >= 0.7;
  }

  getUniqueUsersInGroup(group: any): number {
    if (!group || !group.records) return 0;
    
    const userIds = new Set();
    group.records.forEach((record: any) => {
      const userId = record.usuarioID || 'sem_usuario';
      userIds.add(userId);
    });
    
    return userIds.size;
  }

  getResponseWordCount(response: string): number {
    if (!response) return 0;
    return response.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  filterUsers(): void {
    if (!this.searchTerm || this.searchTerm.trim() === '') {
      this.filteredUsersList = [...this.usersList];
    } else {
      const searchLower = this.searchTerm.toLowerCase();
      this.filteredUsersList = this.usersList.filter(user => 
        user.nome.toLowerCase().includes(searchLower) ||
        user.id.toString().includes(searchLower)
      );
    }
  }

  setGroupingMode(mode: 'user' | 'response' | 'none'): void {
    this.groupingMode = mode;
    this.searchTerm = '';
    this.organizeRecords();
    this.filterGroups();
  }

  getSearchPlaceholder(): string {
    switch (this.groupingMode) {
      case 'user':
        return 'Buscar por usuário...';
      case 'response':
        return 'Buscar por resposta...';
      case 'none':
        return 'Buscar nos registros...';
      default:
        return 'Buscar...';
    }
  }

  getGroupCount(): number {
    return this.filteredGroupsList?.length || 0;
  }

  getGroupLabel(): string {
    switch (this.groupingMode) {
      case 'user':
        return 'Usuários';
      case 'response':
        return 'Respostas';
      case 'none':
        return 'Registros';
      default:
        return 'Grupos';
    }
  }

  getGroupIcon(): string {
    switch (this.groupingMode) {
      case 'user':
        return 'person';
      case 'response':
        return 'text_fields';
      case 'none':
        return 'list';
      default:
        return 'group_work';
    }
  }

  getGroupIconColor(): string {
    switch (this.groupingMode) {
      case 'user':
        return '#3f51b5';
      case 'response':
        return '#4caf50';
      case 'none':
        return '#ff9800';
      default:
        return '#666';
    }
  }

  getGroupTitle(group: any): string {
    switch (this.groupingMode) {
      case 'user':
        return group.nome || `Usuário ${group.id}`;
      case 'response':
        return group.response || 'Resposta vazia';
      case 'none':
        return `Registro #${group.id}`;
      default:
        return 'Grupo';
    }
  }

  getGroupSubtitle(group: any): string {
    switch (this.groupingMode) {
      case 'user':
        return `ID: ${group.id}`;
      case 'response':
        return `${group.records.length} registro${group.records.length !== 1 ? 's' : ''} com esta resposta`;
      case 'none':
        return group.createdAt ? new Date(group.createdAt).toLocaleDateString('pt-BR') : '';
      default:
        return '';
    }
  }

  filterGroups(): void {
    switch (this.groupingMode) {
      case 'user':
        this.filterUsers();
        this.filteredGroupsList = this.filteredUsersList;
        break;
      case 'response':
        this.filterResponses();
        this.filteredGroupsList = this.filteredResponsesList;
        break;
      case 'none':
        this.filterAllRecords();
        break;
      default:
        this.filteredGroupsList = [];
    }
  }

  filterResponses(): void {
    if (!this.searchTerm || this.searchTerm.trim() === '') {
      this.filteredResponsesList = [...this.responsesList];
    } else {
      const searchLower = this.searchTerm.toLowerCase();
      this.filteredResponsesList = this.responsesList.filter(group => 
        group.response.toLowerCase().includes(searchLower)
      );
    }
  }

  filterAllRecords(): void {
    if (!this.searchTerm || this.searchTerm.trim() === '') {
      this.filteredGroupsList = this.records.map(record => ({
        ...record,
        records: [record]
      }));
    } else {
      const searchLower = this.searchTerm.toLowerCase();
      const filtered = this.records.filter(record => {
        const details = this.getSimpleDetailsText(record.detalhesDoRegistro);
        return details.toLowerCase().includes(searchLower) ||
               record.id.toString().includes(searchLower) ||
               (record.usuario && record.usuario.toLowerCase().includes(searchLower));
      });
      this.filteredGroupsList = filtered.map(record => ({
        ...record,
        records: [record]
      }));
    }
  }

  retryLoad(): void {
    this.findRecords();
  }

  viewRecordDetails(record: any): void {
    console.log('Detalhes do registro:', record);
    // Aqui você pode implementar a navegação para uma página de detalhes
    // ou abrir um modal com os detalhes completos
  }

  editRecord(record: any): void {
    console.log('Editando registro:', record);
    
    // Faz uma cópia profunda do registro para não modificar o original
    this.selectedRecord = JSON.parse(JSON.stringify(record));
    
    // Inicializa o campo de detalhes editáveis
    this.editedDetails = this.getSimpleDetailsText(this.selectedRecord.detalhesDoRegistro);
    
    // Mostra o modal
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.selectedRecord = null;
    this.editedDetails = '';
  }

saveRecord(): void {
  if (!this.selectedRecord) return;

  if (this.editedDetails) {
    this.selectedRecord.detalhesDoRegistro = [this.editedDetails];
  }

  const recordToSave = { ...this.selectedRecord };

  if (typeof recordToSave.formulario === 'object' && recordToSave.formulario && 'id' in recordToSave.formulario) {
    recordToSave.formulario = (recordToSave.formulario as any).id;
  }

  if (typeof recordToSave.usuarioID === 'object' && recordToSave.usuarioID && 'id' in recordToSave.usuarioID) {
    recordToSave.usuarioID = (recordToSave.usuarioID as any).id;
  }

  this.registroDoFormularioService.update(this.selectedRecord.id, recordToSave).subscribe({
    next: (response) => {
      console.log('Registro atualizado com sucesso!', response);

      // Recarrega todos os registros para refletir a edição
      this.findRecords();

      // Fecha o modal
      this.closeEditModal();

      alert('Registro atualizado com sucesso!');
    },
    error: (error) => {
      console.error('Erro ao atualizar registro:', error);
      alert('Erro ao salvar o registro. Tente novamente.');
    }
  });
}


  parseEditedDetails(text: string): any {
    // Converte o texto editado de volta para um objeto
    const lines = text.split('\n');
    const details: any = {};
    
    lines.forEach(line => {
      const colonIndex = line.indexOf(':');
      if (colonIndex > -1) {
        const key = line.substring(0, colonIndex).trim();
        const value = line.substring(colonIndex + 1).trim();
        
        if (key && value) {
          // Converte o label de volta para camelCase (aproximado)
          const camelKey = key.toLowerCase().replace(/\s+(.)/g, (match, letter) => letter.toUpperCase());
          details[camelKey] = value;
        }
      }
    });
    
    return Object.keys(details).length > 0 ? details : text;
  }

  /**
   * Obter código da pergunta do registro
   */
  getCodigoPergunta(record: any): string | null {
    // Tenta encontrar o código da pergunta em diferentes campos
    if (record.codigoPergunta) {
      return `Q${String(record.codigoPergunta).padStart(3, '0')}`;
    } else if (record.itemDoFormulario) {
      // Se existe itemDoFormulario, usa como base
      return `Q${String(record.itemDoFormulario).padStart(3, '0')}`;
    } else if (record.item && record.item.codigo) {
      // Se tem item com código
      return `Q${String(record.item.codigo).padStart(3, '0')}`;
    } else if (record.pergunta_codigo) {
      return `Q${String(record.pergunta_codigo).padStart(3, '0')}`;
    } else if (record.id) {
      // Como fallback, usa o ID do registro
      return `Q${String(record.id).padStart(3, '0')}`;
    }
    return null;
  }

  /**
   * Obter códigos únicos das perguntas de um usuário
   */
  getUsuarioCodigosPerguntas(user: any): string[] {
    if (!user || !user.records) {
      return [];
    }
    
    const codigos = user.records
      .map((record: any) => this.getCodigoPergunta(record))
      .filter((codigo: string | null) => codigo !== null) as string[];
    
    // Remove duplicatas e ordena
    return [...new Set(codigos)].sort();
  }

  editGroupResponse(group: any): void {
    console.log('Editando grupo de respostas:', group);
    
    // Faz uma cópia do grupo para não modificar o original
    this.selectedGroup = JSON.parse(JSON.stringify(group));
    
    // Inicializa com a resposta atual
    this.batchEditedResponse = group.response || '';
    
    // Mostra o modal
    this.showBatchEditModal = true;
  }

  closeBatchEditModal(): void {
    this.showBatchEditModal = false;
    this.selectedGroup = null;
    this.batchEditedResponse = '';
  }

  getUserNameFromRecord(record: any): string {
    if (record.nomeUsuario) {
      return record.nomeUsuario;
    } else if (record.usuario_nome) {
      return record.usuario_nome;
    } else if (record.usuario?.nome) {
      return record.usuario.nome;
    } else if (record.usuario?.name) {
      return record.usuario.name;
    } else {
      return `Usuário ${record.usuarioID || 'desconhecido'}`;
    }
  }

  async saveBatchEdit(): Promise<void> {
    if (!this.selectedGroup || !this.batchEditedResponse || this.batchEditedResponse.trim() === '') {
      return;
    }

    console.log('Salvando edição em lote:', {
      group: this.selectedGroup,
      newResponse: this.batchEditedResponse,
      recordsToUpdate: this.selectedGroup.records.length
    });

    // Mostra loading
    this.loading = true;

    try {
      // Array para armazenar todas as promessas de atualização
      const updatePromises: Promise<any>[] = [];

      // Para cada registro no grupo, prepara a atualização
      this.selectedGroup.records.forEach((record: any) => {
        // Cria uma cópia do registro para atualizar
        const recordToUpdate = { ...record };
        
        // Atualiza os detalhes com a nova resposta
        recordToUpdate.detalhesDoRegistro = [this.batchEditedResponse.trim()];
        
        // Converte formulario para string/ID se for um objeto
        if (typeof recordToUpdate.formulario === 'object' && recordToUpdate.formulario && 'id' in recordToUpdate.formulario) {
          recordToUpdate.formulario = (recordToUpdate.formulario as any).id;
        }

        // Adiciona campos de auditoria
        recordToUpdate.wasEdited = true;
        recordToUpdate.editedAt = new Date().toISOString();
        recordToUpdate.editedBy = 'Sistema - Edição em Lote';

        // Cria a promessa de atualização
        const updatePromise = this.registroDoFormularioService.update(recordToUpdate.id, recordToUpdate).toPromise();
        updatePromises.push(updatePromise);
      });

      // Executa todas as atualizações em paralelo
      await Promise.all(updatePromises);

      console.log(`${this.selectedGroup.records.length} registros atualizados com sucesso!`);

      // Atualiza os registros localmente
      this.selectedGroup.records.forEach((record: any) => {
        record.detalhesDoRegistro = [this.batchEditedResponse.trim()];
        record.wasEdited = true;
        record.editedAt = new Date().toISOString();
        record.editedBy = 'Sistema - Edição em Lote';

        // Encontra e atualiza na lista principal
        const mainRecord = this.records.find(r => r.id === record.id);
        if (mainRecord) {
          mainRecord.detalhesDoRegistro = [this.batchEditedResponse.trim()];
          mainRecord.wasEdited = true;
          mainRecord.editedAt = new Date().toISOString();
          mainRecord.editedBy = 'Sistema - Edição em Lote';
        }
      });

      // Reorganiza os dados com a nova resposta
      this.organizeRecords();
      this.filterGroups();

      // Fecha o modal
      this.closeBatchEditModal();

      // Feedback visual (você pode implementar uma notificação aqui)
      alert(`${this.selectedGroup.records.length} registros foram atualizados com sucesso!`);

    } catch (error) {
      console.error('Erro ao salvar edição em lote:', error);
      alert('Erro ao salvar as alterações. Tente novamente.');
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  protected buildResourceForm(): void {
    this.resourceForm = this.formBuilder.group({
      id: [null],
    });

  }
}
