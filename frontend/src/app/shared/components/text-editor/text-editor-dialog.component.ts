import { Component, Inject, ViewEncapsulation } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { QuillEditorComponent } from 'ngx-quill';
import { CommonModule } from '@angular/common';

// --- IMPORTAÇÕES PARA O REDIMENSIONAMENTO ---
import Quill from 'quill';
import BlotFormatter from 'quill-blot-formatter';

// Registra o módulo (com proteção para evitar erro de duplo registro)
try {
  Quill.register('modules/blotFormatter', BlotFormatter);
} catch (e) {
  console.warn('BlotFormatter já registrado', e);
}

@Component({
  selector: 'app-editor-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatToolbarModule,
    MatIconModule,
    QuillEditorComponent,
    ReactiveFormsModule
  ],
  encapsulation: ViewEncapsulation.None,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; background: white; }
    
    .editor-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      position: relative;
    }

    /* Container da Toolbar */
    #custom-toolbar {
      border-bottom: 1px solid #e0e0e0;
      background: #f8f9fa;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    /* Primeira linha (Sempre visível) */
    .basic-options {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: nowrap;
    }

    .basic-tools {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    /* Área de opções extras (Expansível) */
    .advanced-options {
      overflow: hidden;
      transition: all 0.3s ease-in-out;
      max-height: 0;
      opacity: 0;
      border-top: 0px solid transparent;
    }

    .advanced-options.expanded {
      max-height: 400px;
      opacity: 1;
      border-top: 1px dashed #ddd;
      padding-top: 10px;
      overflow-y: auto;
    }

    /* Estilização dos grupos de botões do Quill */
    .ql-formats {
      margin-right: 10px !important;
      margin-bottom: 5px !important;
      display: inline-block;
      vertical-align: middle;
    }

    .ql-picker { vertical-align: middle; }

    quill-editor { height: 100%; display: flex; flex-direction: column; }
    
    ::ng-deep .ql-container { 
      flex: 1; 
      overflow-y: auto; 
      font-size: 16px; 
      border: none !important; 
      position: relative;
    }

    /* --- ESTILOS DO REDIMENSIONADOR (BLOT FORMATTER) --- */
    .blot-formatter__overlay {
      z-index: 9999 !important;
      border: 1px dashed #007bff !important; /* Borda azul pontilhada quando selecionado */
    }
    .blot-formatter__resize-handle {
      box-sizing: border-box;
      border: 1px solid white;
      background-color: #007bff !important;
      width: 10px !important;
      height: 10px !important;
    }
  `],
  template: `
    <mat-toolbar color="primary">
      <button mat-icon-button (click)="cancel()"><mat-icon>close</mat-icon></button>
      <span>Editor Completo</span>
      <span style="flex: 1 1 auto;"></span>
      <button mat-button (click)="confirm()">SALVAR</button>
    </mat-toolbar>

    <div class="editor-container">
      
      <div id="custom-toolbar">
        
        <div class="basic-options">
          <div class="basic-tools">
            <span class="ql-formats">
              <button class="ql-bold"></button>
              <button class="ql-italic"></button>
              <button class="ql-underline"></button>
            </span>
            
            <span class="ql-formats">
              <button class="ql-list" value="ordered"></button>
              <button class="ql-list" value="bullet"></button>
            </span>
          </div>

          <button mat-icon-button (click)="isExpanded = !isExpanded" color="primary">
            <mat-icon>{{ isExpanded ? 'expand_less' : 'tune' }}</mat-icon>
          </button>
        </div>

        <div class="advanced-options" [class.expanded]="isExpanded">
          
          <span class="ql-formats">
            <select class="ql-header">
              <option value="1">Título 1</option>
              <option value="2">Título 2</option>
              <option value="3">Título 3</option>
              <option selected>Normal</option>
            </select>
          </span>
          
          <span class="ql-formats">
            <select class="ql-size">
              <option value="small">Pequeno</option>
              <option selected>Normal</option>
              <option value="large">Grande</option>
              <option value="huge">Enorme</option>
            </select>
          </span>

          <span class="ql-formats">
            <select class="ql-color"></select>
            <select class="ql-background"></select>
          </span>

          <span class="ql-formats">
            <button class="ql-align" value=""></button>
            <button class="ql-align" value="center"></button>
            <button class="ql-align" value="right"></button>
            <button class="ql-align" value="justify"></button>
          </span>

          <span class="ql-formats">
            <button class="ql-strike"></button>
            <button class="ql-blockquote"></button>
            <button class="ql-code-block"></button>
          </span>

          <span class="ql-formats">
            <button class="ql-script" value="sub"></button>
            <button class="ql-script" value="super"></button>
            <button class="ql-indent" value="-1"></button>
            <button class="ql-indent" value="+1"></button>
            <button class="ql-direction" value="rtl"></button>
          </span>

          <span class="ql-formats">
            <select class="ql-font">
              <option selected>Sans Serif</option>
              <option value="serif">Serif</option>
              <option value="monospace">Monospace</option>
            </select>
          </span>

          <span class="ql-formats">
            <button class="ql-link"></button>
            <button class="ql-image"></button>
            <button class="ql-video"></button>
            <button class="ql-clean"></button>
          </span>

        </div>
      </div>

      <quill-editor 
        [formControl]="editorControl"
        [modules]="editorModules"
        placeholder="Digite o conteúdo aqui...">
      </quill-editor>

    </div>
  `
})
export class EditorDialogComponent {
  editorControl = new FormControl('');
  isExpanded = false; 

  // Configuração combinada: Toolbar Customizada + Plugin de Imagem
  editorModules = {
    toolbar: {
      container: '#custom-toolbar' // Aponta para o ID da div acima
    },
    blotFormatter: {} // Ativa o redimensionamento
  };

  constructor(
    public dialogRef: MatDialogRef<EditorDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { content: string }
  ) {
    if (data?.content) {
      this.editorControl.setValue(data.content);
    }
  }

  cancel(): void { this.dialogRef.close(); }
  confirm(): void { this.dialogRef.close(this.editorControl.value); }
}