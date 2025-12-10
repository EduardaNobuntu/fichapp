import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubformCompositeComponent } from './subform-composite.component';

describe('SubformCompositeComponent', () => {
  let component: SubformCompositeComponent;
  let fixture: ComponentFixture<SubformCompositeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubformCompositeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubformCompositeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
