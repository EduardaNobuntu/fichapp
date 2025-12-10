import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListRegistroDoFormularioComponent } from './list-registro-do-formulario.component';

describe('ListRegistroDoFormularioComponent', () => {
  let component: ListRegistroDoFormularioComponent;
  let fixture: ComponentFixture<ListRegistroDoFormularioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListRegistroDoFormularioComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListRegistroDoFormularioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
