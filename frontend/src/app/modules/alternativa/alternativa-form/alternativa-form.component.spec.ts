import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AlternativaFormComponent } from './alternativa-form.component';

describe('AlternativaFormComponent', () => {
  let component: AlternativaFormComponent;
  let fixture: ComponentFixture<AlternativaFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlternativaFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AlternativaFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
