import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListFormularioComponent } from './list-formulario.component';

describe('ListFormularioComponent', () => {
  let component: ListFormularioComponent;
  let fixture: ComponentFixture<ListFormularioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListFormularioComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListFormularioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
