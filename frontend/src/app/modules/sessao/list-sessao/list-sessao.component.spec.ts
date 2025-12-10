import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListSessaoComponent } from './list-sessao.component';

describe('ListSessaoComponent', () => {
  let component: ListSessaoComponent;
  let fixture: ComponentFixture<ListSessaoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListSessaoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListSessaoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
