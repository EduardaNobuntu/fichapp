import { TestBed } from '@angular/core/testing';

import { TempSubformBufferService } from './temp-subform-buffer.service';

describe('TempSubformBufferService', () => {
  let service: TempSubformBufferService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TempSubformBufferService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
