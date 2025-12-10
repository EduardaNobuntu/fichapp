import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransmissaoFormComponent } from './transmissao-form.component';

describe('TransmissaoFormComponent', () => {
  let component: TransmissaoFormComponent;
  let fixture: ComponentFixture<TransmissaoFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransmissaoFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TransmissaoFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
