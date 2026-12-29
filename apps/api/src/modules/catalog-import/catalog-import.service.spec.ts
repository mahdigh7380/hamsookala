import { CatalogImportService } from './catalog-import.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('CatalogImportService', () => {
  const prisma: any = {};
  const service = new CatalogImportService(prisma as PrismaService);

  it('should detect category separator rows and parse products matching price_list.xlsx', () => {
    const { items, errors } = service.parseRows([
      { 'کد محصول': 'دسته‌بندی: کابل' },
      {
        'کد محصول': '1446',
        'نام محصول': 'کابل S23 ORG',
        'قیمت چکی': '432,000 تومان',
        'قیمت نقدی': '376,000 تومان',
        'قیمت پایه درهم': '5.52930056710775',
      },
      {
        'کد محصول': '1446',
        'نام محصول': 'کابل تکراری',
        'قیمت پایه درهم': '5.0',
      },
      {
        'کد محصول': '9999',
        'نام محصول': 'کالای با قیمت خراب',
        'قیمت پایه درهم': 'abc',
      },
    ]);

    expect(items).toHaveLength(1);
    expect(items[0].sku).toBe('1446');
    expect(items[0].categoryName).toBe('کابل');
    expect(items[0].chequePriceToman).toBe('432000');
    expect(items[0].cashPriceToman).toBe('376000');
    expect(errors).toHaveLength(2);
  });

  it('parses worksheet matrices, Persian digits and attached embedded images', () => {
    const row: any = ['2001', 'کابل تست', '۱,۲۰۰,۰۰۰ تومان', '۱,۱۰۰,۰۰۰ تومان', 'برند Apple\nطول 2 متر: مناسب شارژ سریع', '', '', '', '۲.۵'];
    row.embeddedImages = ['/products/excel/2001-6.jpeg'];
    const { items, errors } = service.parseRows([
      ['کد محصول', 'نام محصول', 'قیمت چکی', 'قیمت نقدی', 'توضیحات', 'تصویر 1', 'تصویر 2', 'تصویر 3', 'قیمت پایه درهم'],
      ['دسته‌بندی: کابل', '', '', '', '', '', '', '', ''],
      row,
    ]);
    expect(errors).toHaveLength(0);
    expect(items).toHaveLength(1);
    expect(items[0].aedBasePrice).toBe('2.500000');
    expect(items[0].cashPriceToman).toBe('1100000');
    expect(items[0].attributes).toEqual({ برند: 'Apple', طول: '2 متر' });
    expect(items[0].images).toEqual(['/products/excel/2001-6.jpeg']);
    expect(items[0].features).toContain('مناسب شارژ سریع');
  });
});
