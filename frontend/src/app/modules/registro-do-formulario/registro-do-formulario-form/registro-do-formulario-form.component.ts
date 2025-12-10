import { AfterViewInit, Component, Injector, OnDestroy, ViewChild, ViewContainerRef } from "@angular/core"; 
import { RegistroDoFormulario } from "app/modules/registro-do-formulario/shared/registro-do-formulario.model"; 
import { RegistroDoFormularioService } from "../shared/registro-do-formulario.service"; 
import { ActivatedRoute, Router } from '@angular/router';
import { BaseResourceFormComponent } from "app/shared/components/form/form.component";  
import { FormGeneratorService } from "app/shared/services/form-generator.service";  
import { GeneratedFormFactoryService } from "app/shared/services/generated-form-factory.service";  
import { environment } from "environments/environment"; 
import { Subject, takeUntil } from "rxjs"; 
import { NavigationHistoryService } from "app/shared/services/navegation-history.service";

@Component({
  selector: 'app-details-registro-do-formulario',
  templateUrl: './registro-do-formulario-form.component.html',
  styleUrls: ['./registro-do-formulario-form.component.scss']
})
export class RegistroDoFormularioFormComponent extends BaseResourceFormComponent<RegistroDoFormulario> implements AfterViewInit, OnDestroy { 


  JSONPath : string = environment.registroDoFormularioJSONPath; 

  @ViewChild('placeToRender', {read: ViewContainerRef}) target!: ViewContainerRef; 
  /** 
   * Subject responsável por remover os observadores que estão rodando na pagina no momento do componente ser deletado. 
   */ 
//  private ngUnsubscribe = new Subject(); 

  constructor(
    protected registroDoFormularioService: RegistroDoFormularioService,//Linha alterável com base na classe 
    protected injector: Injector, 
    private generatedFormFactoryService: GeneratedFormFactoryService, 
    private formGeneratorService: FormGeneratorService,
          navigationHistoryService: NavigationHistoryService
    
  ) { 
    super(injector, new RegistroDoFormulario(), registroDoFormularioService, RegistroDoFormulario.fromJson, navigationHistoryService);//Linha alterável com base na classe 
    this.buildResourceForm(); 
  } 

  ngAfterViewInit(): void { 
    this.formGeneratorService.getJSONFromDicionario(this.JSONPath).pipe(takeUntil(this.ngUnsubscribe)).subscribe((JSONDictionary: any) => {

      this.generatedFormFactoryService.getDataToCreateFrom(JSONDictionary, this.target, ()=>{this.loadResource()}, this.resourceForm, ()=>{this.submitForm()}, ()=>{this.deleteResource()}, this.currentAction) 
    }); 
  } 

  getDataFromAPI() { 
    super.ngOnInit(); 
  } 

  protected buildResourceForm(): void { 
    this.resourceForm = this.formBuilder.group({ 
      id: [null], 
    }); 
  } 

//  ngOnDestroy(): void { 
//    this.ngUnsubscribe.next(null); 
//    this.ngUnsubscribe.complete(); 
//  } 
}
