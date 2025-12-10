import { Injectable, Injector } from '@angular/core'; 
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Formulario } from "app/modules/formulario/shared/formulario.model";
import { BaseResourceService } from 'app/shared/services/shared.service'; 
import { environment } from 'environments/environment'; 

@Injectable({
  providedIn: 'root'
})
export class FormularioService extends BaseResourceService<Formulario> {

  protected http: HttpClient 

  constructor(protected override injector: Injector) { 
    var url = environment.backendUrl+"/api/formularios"; 
    super(url, injector, Formulario.fromJson) 
  } 

  // Novo método para buscar todos os formulários com headers customizados
  getAllWithHeaders(tenantId: string, userSession: string): Observable<Formulario[]> {
    const headers = {
      'X-Tenant-ID': tenantId,
      'usersession': userSession
    };
    return this.getAll(headers);
  }

  
  exportToJson(id: number): Observable<any> {
    const exportUrl = `${this.apiPath}/export/${id}`;
    return this.http.get(exportUrl);
  }

  saveJson(jsonData: any): Observable<any> {
    const saveUrl = `${this.apiPath}/saveJson`;
    return this.http.post(saveUrl, jsonData);
  }

  getItemDoFormulario(id: number, descricao: string): Observable<any> {
    const url = `${this.apiPath}/item/${id}/${descricao}`;
    return this.http.get(url);
  }
}
