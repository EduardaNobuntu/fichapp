import { Injectable, Injector } from '@angular/core'; 
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Alternativa } from "app/modules/alternativa/shared/alternativa.model";
import { BaseResourceService } from 'app/shared/services/shared.service'; 
import { environment } from 'environments/environment'; 

@Injectable({
  providedIn: 'root'
})
export class AlternativaService extends BaseResourceService<Alternativa> {

  protected http: HttpClient 

  constructor(protected override injector: Injector) { 
    var url = environment.backendUrl+"/api/alternativas"; 

    super(url, injector, Alternativa.fromJson) 
  } 
}
