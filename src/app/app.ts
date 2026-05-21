import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TimeoutError, finalize, timeout } from 'rxjs';
import { CustomerApiService } from './customer-api.service';
import { ApiError, CreateCustomerRequest, Customer } from './customer.model';

interface CustomerForm {
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  email: FormControl<string>;
  phoneNumber: FormControl<string>;
  address: FormControl<string>;
}

@Component({
  selector: 'app-root',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly customerApi = inject(CustomerApiService);
  private readonly requestTimeoutMs = 10000;

  protected readonly customers = signal<Customer[]>([]);
  protected readonly selectedCustomer = signal<Customer | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly deletingId = signal<number | null>(null);
  protected readonly finding = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly searchMode = signal(false);
  protected readonly currentPage = signal(1);
  protected readonly pageSize = signal(5);
  protected readonly pageSizeOptions = [5, 10, 20];

  protected readonly customerCount = computed(() => this.customers().length);
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.customerCount() / this.pageSize())),
  );
  protected readonly pageStart = computed(() =>
    this.customerCount() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1,
  );
  protected readonly pageEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.customerCount()),
  );
  protected readonly paginatedCustomers = computed(() => {
    const startIndex = (this.currentPage() - 1) * this.pageSize();
    return this.customers().slice(startIndex, startIndex + this.pageSize());
  });
  protected readonly isEditing = computed(() => this.selectedCustomer() !== null);

  protected readonly lookupId = new FormControl<number | null>(null);

  protected readonly customerForm = new FormGroup<CustomerForm>({
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(60)],
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(60)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(120)],
    }),
    phoneNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(30)],
    }),
    address: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(240)],
    }),
  });

  ngOnInit(): void {
    this.loadCustomers();
  }

  protected loadCustomers(): void {
    this.clearMessages();
    this.loading.set(true);

    this.customerApi
      .getAllCustomers()
      .pipe(
        timeout(this.requestTimeoutMs),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (customers) => {
          this.customers.set(customers);
          this.searchMode.set(false);
          this.currentPage.set(1);
        },
        error: (error: unknown) => this.showError(error, 'Unable to load customers.'),
      });
  }

  protected saveCustomer(): void {
    this.clearMessages();

    if (this.customerForm.invalid) {
      this.customerForm.markAllAsTouched();
      this.errorMessage.set('Please fix the highlighted fields.');
      return;
    }

    const formValue = this.customerForm.getRawValue();
    const request = this.toRequest(formValue);
    const selected = this.selectedCustomer();
    const saveRequest = selected
      ? this.customerApi.updateCustomer({ id: selected.id, ...request })
      : this.customerApi.createCustomer(request);

    this.saving.set(true);
    saveRequest
      .pipe(
        timeout(this.requestTimeoutMs),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (customer) => {
          if (selected) {
            this.customers.update((customers) =>
              customers.map((current) => (current.id === customer.id ? customer : current)),
            );
            this.successMessage.set('Customer updated.');
          } else {
            this.customers.update((customers) => [customer, ...customers]);
            this.currentPage.set(1);
            this.successMessage.set('Customer created.');
          }

          this.resetForm();
        },
        error: (error: unknown) => this.showError(error, 'Unable to save customer.'),
      });
  }

  protected editCustomer(customer: Customer): void {
    this.clearMessages();
    this.selectedCustomer.set(customer);
    this.customerForm.setValue({
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      phoneNumber: customer.phoneNumber ?? '',
      address: customer.address ?? '',
    });
  }

  protected resetForm(): void {
    this.selectedCustomer.set(null);
    this.customerForm.reset({
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      address: '',
    });
  }

  protected deleteCustomer(customer: Customer): void {
    const shouldDelete = window.confirm(`Delete ${customer.firstName} ${customer.lastName}?`);

    if (!shouldDelete) {
      return;
    }

    this.clearMessages();
    this.deletingId.set(customer.id);

    this.customerApi
      .deleteCustomer(customer.id)
      .pipe(
        timeout(this.requestTimeoutMs),
        finalize(() => this.deletingId.set(null)),
      )
      .subscribe({
        next: () => {
          this.customers.set(this.customers().filter((current) => current.id !== customer.id));
          this.clampCurrentPage();
          if (this.selectedCustomer()?.id === customer.id) {
            this.resetForm();
          }
          this.successMessage.set('Customer deleted.');
        },
        error: (error: unknown) => this.showError(error, 'Unable to delete customer.'),
      });
  }

  protected findCustomer(event?: Event): void {
    event?.preventDefault();
    this.clearMessages();
    const id = this.lookupId.value;

    if (!id || id < 1) {
      this.customers.set([]);
      this.currentPage.set(1);
      this.resetForm();
      this.searchMode.set(false);
      this.errorMessage.set('Enter a valid customer ID.');
      return;
    }

    this.finding.set(true);

    this.customerApi
      .getCustomerById(id)
      .pipe(
        timeout(this.requestTimeoutMs),
        finalize(() => this.finding.set(false)),
      )
      .subscribe({
        next: (customer) => this.showFoundCustomer(customer),
        error: (error: unknown) => {
          this.clearFoundCustomer();
          this.showError(error, `Customer #${id} not found.`);
        },
      });
  }

  protected trackCustomer(_index: number, customer: Customer): number {
    return customer.id;
  }

  protected fieldInvalid(fieldName: keyof CustomerForm): boolean {
    const field = this.customerForm.controls[fieldName];
    return field.invalid && (field.dirty || field.touched);
  }

  protected setPageSize(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.pageSize.set(value);
    this.currentPage.set(1);
  }

  protected previousPage(): void {
    this.currentPage.update((page) => Math.max(1, page - 1));
  }

  protected nextPage(): void {
    this.currentPage.update((page) => Math.min(this.totalPages(), page + 1));
  }

  protected backToList(): void {
    this.lookupId.setValue(null);
    this.resetForm();
    this.loadCustomers();
  }

  private toRequest(formValue: CustomerFormValue): CreateCustomerRequest {
    return {
      firstName: formValue.firstName.trim(),
      lastName: formValue.lastName.trim(),
      email: formValue.email.trim(),
      phoneNumber: this.optionalValue(formValue.phoneNumber),
      address: this.optionalValue(formValue.address),
    };
  }

  private optionalValue(value: string): string | undefined {
    const trimmedValue = value.trim();
    return trimmedValue ? trimmedValue : undefined;
  }

  private showFoundCustomer(customer: Customer): void {
    this.customers.set([customer]);
    this.searchMode.set(true);
    this.currentPage.set(1);
    this.editCustomer(customer);
    this.successMessage.set(`Loaded customer #${customer.id}.`);
  }

  private clearFoundCustomer(): void {
    this.customers.set([]);
    this.searchMode.set(true);
    this.currentPage.set(1);
    this.resetForm();
  }

  private clampCurrentPage(): void {
    this.currentPage.update((page) => Math.min(Math.max(1, page), this.totalPages()));
  }

  private showError(error: unknown, fallbackMessage: string): void {
    if (error instanceof TimeoutError) {
      this.errorMessage.set(
        'Request timed out. Check whether the backend and Redis are responding.',
      );
      return;
    }

    if (error instanceof HttpErrorResponse) {
      const apiError = error.error as Partial<ApiError> | string | null;

      if (typeof apiError === 'string') {
        this.errorMessage.set(apiError || fallbackMessage);
        return;
      }

      const validationMessages = apiError?.errors ? Object.values(apiError.errors) : [];
      this.errorMessage.set(validationMessages[0] ?? apiError?.message ?? fallbackMessage);
      return;
    }

    this.errorMessage.set(fallbackMessage);
  }

  private clearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }
}

type CustomerFormValue = ReturnType<FormGroup<CustomerForm>['getRawValue']>;
