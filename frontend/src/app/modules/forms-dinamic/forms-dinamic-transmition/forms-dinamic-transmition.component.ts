import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { FormularioService } from 'app/modules/formulario/shared/formulario.service';
import { TransmissaoService } from 'app/modules/transmissao/shared/transmissao.service';
import { SharedModule } from 'app/shared/shared.module';
import { ContatoService } from 'app/modules/contato/shared/contato.service';
import { EmailEditorComponent } from 'app/shared/components/email-editor/email-editor.component';

@Component({
  selector: 'app-forms-dinamic-transmition',
  standalone: true,
  imports: [FormsModule, CommonModule, SharedModule, MatIconModule],
  templateUrl: './forms-dinamic-transmition.component.html',
  styleUrl: './forms-dinamic-transmition.component.scss'
})
export class FormsDinamicTransmitionComponent implements OnInit {

  formulario: any;
  formID: string;
  contatos: any[] = []; // Adicione esta linha


  constructor(private formularioService: FormularioService,
    private contatoService: ContatoService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef, // adicione isso,
    private dialog: MatDialog


  ) { }

  ngOnInit(): void {
    this.formID = this.route.snapshot.params['id'];
    this.getFormulario();
    console.log(this.contatos)
  }

  getFormulario() {
    this.formularioService.getById(this.formID).subscribe((data: any) => {
      this.formulario = data;
      console.log('Formulario recebido:', this.formulario);
      if (this.formulario.contato && Array.isArray(this.formulario.contato)) {
        for (const contatoId of this.formulario.contato) {
          this.getTransmissao(contatoId.id);
        }
      }
    })
  }

  getTransmissao(contatoId: string) {
    this.contatoService.getById(contatoId).subscribe((contato: any) => {
      console.log('Transmissao recebida:', contato);
      this.contatos.push(contato);
      this.cdr.detectChanges(); // force update

      console.log('Contatos array:', this.contatos);
    })
  }

  enviarEmails() {
    if (this.contatos?.length) {
      for (const contato of this.contatos) {
        this.contatoService.enviarEmailsContatos(this.formID, contato).subscribe({
          next: (res) => {
            console.log(`E-mail enviado para ${contato.email}`, res);
            alert(`E-mail enviado para ${contato.nome}!`);
          },
          error: (err) => {
            console.error(`Erro ao enviar para ${contato.email}`, err)
            alert(`Erro ao enviar para ${contato.nome}`);
          }
        });
      }
    }
  }

  abrirEditorEmail() {
    this.dialog.open(EmailEditorComponent, {
      width: '90vw',
      height: '90vh',
      maxWidth: '95vw'
    });
  }


}
