import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class ExcelUploadService {
    url = environment.backendUrl + '/excel';

  constructor(private http: HttpClient, private snackBar: MatSnackBar) {}

  uploadExcel(file: File, tableName: string, formularioId?: number): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('tableName', tableName ? tableName.toLowerCase() : '');
    if (formularioId !== undefined) {
      formData.append('formularioId', formularioId.toString());
    }
    let url = this.url + '/upload';
    if (tableName && tableName.toLowerCase().includes('contato')) {
      url = this.url + '/upload-contato';
    }
    return new Observable(observer => {
      this.http.post(url, formData).subscribe({
        next: (res) => {
          this.snackBar.open('Upload realizado com sucesso!', 'Fechar', { duration: 2500 });
          observer.next(res);
          observer.complete();
        },
        error: (err) => {
          this.snackBar.open('Erro ao enviar arquivo!', 'Fechar', { duration: 3000 });
          observer.error(err);
        }
      });
    });
  }
}
