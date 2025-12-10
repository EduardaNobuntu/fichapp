import { AfterViewInit, Component, Injector, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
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
import { NavigationHistoryService } from 'app/shared/services/navegation-history.service';

@Component({
  selector: 'app-forms-dinamic-session',
  standalone: true,
  imports: [FormsModule, CommonModule, SharedModule, MatIconModule],
  templateUrl: './forms-dinamic-session.component.html',
  styleUrl: './forms-dinamic-session.component.scss'
})
export class FormsDinamicSessionComponent extends BaseResourceFormComponent<Resposta> implements AfterViewInit, OnDestroy, OnInit {

  formID: number;
  jsonData: any;
  @ViewChild('placeToRender', { read: ViewContainerRef }) target!: ViewContainerRef;
  registroDoFormulario: RegistroDoFormulario = new RegistroDoFormulario();
  formDinamic: FormGroup;
  sessoesDoFormulario: any[];
  isFormSession: boolean;
  formName: string;

  constructor(protected injector: Injector,
    protected formularioService: FormularioService,
    private formGeneratorService: FormGeneratorService,
    private generatedFormFactoryService: GeneratedFormFactoryService,
    protected registroDoFormularioService: RegistroDoFormularioService,
    private cdr: ChangeDetectorRef,
          navigationHistoryService: NavigationHistoryService,
    

  ) {
    super(injector, new Resposta(), registroDoFormularioService, Resposta.fromJson, navigationHistoryService);
    this.buildResourceForm();
  }

  ngAfterViewInit(): void {
    this.formID = this.route.snapshot.params['id'];
    this.exportToJson();
    this.cdr.detectChanges();
  }

  exportToJson() {
    // OFFLINE
    if (!navigator.onLine) {
      const formulariosJsonOffline = JSON.parse(localStorage.getItem('formulariosJsonOffline') || '[]');
      const formularioJson = formulariosJsonOffline.find((f: any) => Number(f.id) === Number(this.formID))?.json;

      if (formularioJson) {
        console.log('Carregando JSON do localStorage:', formularioJson);
        this.jsonData = formularioJson.data;
        this.cdr.detectChanges();
        const nameJson = this.jsonData.config.name;
        this.buildJson(nameJson);
        console.log('JSON carregado do localStorage:', this.jsonData);
      } else {
        console.error('Formulário não disponível offline.');
      }
      return;
    }


    // ONLINE
    this.formularioService.exportToJson(this.formID).subscribe({
      next: (json) => {
        this.jsonData = json.data;
        const nameJson = this.jsonData.config.name;
        this.formularioService.saveJson(this.jsonData).subscribe({
          next: () => {
            this.buildJson(nameJson);
          },
          error: (err) => {
            console.error('Erro ao salvar o JSON no backend:', err);
          }
        });
      },
      error: (err) => {
        console.error('Erro ao chamar exportToJson:', err);
      }
    });
  }

  buildJson(jsonName: any) {
    if (!navigator.onLine) {
      // OFFLINE
      const dictionary = this.jsonData;

      if (dictionary) {
        this.generatedFormFactoryService.getDataToCreateFrom(
          dictionary,
          this.target,
          () => { this.loadResource(); },
          this.resourceForm,
          () => { this.submitFormDinamic(); },
          () => { this.deleteResource(); },
          "new"
        );
      } else {
        console.error('Dicionário não disponível offline.');
      }
      return;
    }

    // ONLINE
    const jsonUrl = `../../../../assets/dicionario/formulario_${jsonName}.json`;
    this.formGeneratorService.getJSONFromDicionario(jsonUrl).pipe(takeUntil(this.ngUnsubscribe)).subscribe((JSONDictionary: any) => {
      this.generatedFormFactoryService.getDataToCreateFrom(
        JSONDictionary,
        this.target,
        () => { this.loadResource(); },
        this.resourceForm,
        () => { this.submitFormDinamic(); },
        () => { this.deleteResource(); },
        "new"
      );
    });
    this.sessoesDoFormulario = this.jsonData.config.sessions;
    this.isFormSession = this.jsonData.config.isFormSession ;
    this.formName = this.jsonData.config.name;

  }

  openForm(sessao: any) {
    if (navigator.onLine) {
      this.router.navigate([`formsdinamic/${this.formID}/resp/${sessao}`]);
    } else {
      // Salva o id selecionado para a próxima tela buscar do localStorage
      localStorage.setItem('formularioSelecionadoOffline', this.formID.toString());
      this.router.navigate([`formsdinamic/${this.formID}/resp/${sessao}`]);
    }
  }

  protected buildResourceForm(): void {
    this.resourceForm = this.formBuilder.group({
      id: [null],
    });

  }
}
