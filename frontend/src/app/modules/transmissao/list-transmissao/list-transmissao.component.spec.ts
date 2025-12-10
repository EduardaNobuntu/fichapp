import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListTransmissaoComponent } from './list-transmissao.component';

describe('ListTransmissaoComponent', () => {
  let component: ListTransmissaoComponent;
  let fixture: ComponentFixture<ListTransmissaoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListTransmissaoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListTransmissaoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
