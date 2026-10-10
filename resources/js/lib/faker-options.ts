export interface FakerFieldRule {
    key: string;
    fakerMethod: string;
    parentKey?: string;
    isArrayItem?: boolean;
    depth?: number;
}

export const FAKER_METHOD_OPTIONS: Array<{
    group: string;
    options: Array<{ value: string; label: string }>;
}> = [
    {
        group: 'Identity / Identitas & ID',
        options: [
            { value: '(string) Str::uuid()', label: '(string) Str::uuid() - UUID String' },
            { value: "fake()->unique()->numerify('###')", label: "fake()->unique()->numerify('###') - Kode Unik 3 Digit" },
            { value: "fake()->numerify('4.1.##.###')", label: "fake()->numerify('4.1.##.###') - Format Akun / Rekening" },
            { value: 'fake()->uuid()', label: 'fake()->uuid() - UUID v4' },
            { value: 'fake()->name()', label: 'fake()->name() - Nama Lengkap' },
            { value: 'fake()->firstName()', label: 'fake()->firstName() - Nama Depan' },
            { value: 'fake()->lastName()', label: 'fake()->lastName() - Nama Belakang' },
            { value: 'fake()->userName()', label: 'fake()->userName() - Username' },
            { value: 'fake()->nik()', label: 'fake()->nik() - NIK KTP (16 Digit id_ID)' },
        ],
    },
    {
        group: 'Custom & Common Gateway Values',
        options: [
            { value: "'success'", label: "'success' - Status Sukses" },
            { value: 'null', label: 'null - Nilai Kosong / Null' },
            { value: "$created = fake()->dateTimeBetween('-2 years', '-1 month')", label: "$created = fake()->dateTimeBetween('-2 years', '-1 month') - Waktu Dibuat" },
            { value: "fake()->dateTimeBetween($created, 'now')", label: "fake()->dateTimeBetween($created, 'now') - Waktu Diperbarui" },
            { value: 'fake()->sentence(3)', label: 'fake()->sentence(3) - Keterangan 3 Kata' },
            { value: 'fake()->word()', label: 'fake()->word() - Satu Kata / Jenis' },
        ],
    },
    {
        group: 'Person / Identitas',
        options: [
            { value: 'fake()->name()', label: 'fake()->name() - Nama Lengkap' },
            { value: 'fake()->firstName()', label: 'fake()->firstName() - Nama Depan' },
            { value: 'fake()->lastName()', label: 'fake()->lastName() - Nama Belakang' },
            { value: 'fake()->title()', label: 'fake()->title() - Gelar / Sapaan (Mr., Dr., Prof.)' },
            { value: 'fake()->prefix()', label: 'fake()->prefix() - Prefix Nama (Bpk., Ibu, Dr.)' },
            { value: 'fake()->suffix()', label: 'fake()->suffix() - Suffix Nama (Jr., PhD, S.Kom)' },
            { value: 'fake()->gender()', label: 'fake()->gender() - Gender (male / female)' },
            { value: 'fake()->firstNameMale()', label: 'fake()->firstNameMale() - Nama Depan Pria' },
            { value: 'fake()->firstNameFemale()', label: 'fake()->firstNameFemale() - Nama Depan Wanita' },
            { value: "fake()->name('female')", label: "fake()->name('female') - Nama Lengkap Wanita" },
            { value: 'fake()->userName()', label: 'fake()->userName() - Username' },
            { value: 'fake()->nik()', label: 'fake()->nik() - NIK KTP (16 Digit id_ID)' },
            { value: 'fake()->ssn()', label: 'fake()->ssn() - Nomor SSN' },
            { value: "fake('id_ID')->name()", label: "fake('id_ID')->name() - Nama Locale Indonesia" },
        ],
    },
    {
        group: 'Contact / Kontak',
        options: [
            { value: 'fake()->phoneNumber()', label: 'fake()->phoneNumber() - Nomor Telepon' },
            { value: 'fake()->e164PhoneNumber()', label: 'fake()->e164PhoneNumber() - Format E.164 (+62...)' },
            { value: 'fake()->email()', label: 'fake()->email() - Email Standar' },
            { value: 'fake()->unique()->safeEmail()', label: 'fake()->unique()->safeEmail() - Email Unik (Safe)' },
            { value: 'fake()->safeEmail()', label: 'fake()->safeEmail() - Email Aman (@example.com)' },
            { value: 'fake()->freeEmail()', label: 'fake()->freeEmail() - Free Email (@gmail, @yahoo)' },
            { value: 'fake()->companyEmail()', label: 'fake()->companyEmail() - Email Perusahaan (@company.com)' },
        ],
    },
    {
        group: 'Address / Alamat',
        options: [
            { value: 'fake()->address()', label: 'fake()->address() - Alamat Lengkap' },
            { value: 'fake()->streetAddress()', label: 'fake()->streetAddress() - Alamat Jalan & Nomor' },
            { value: 'fake()->streetName()', label: 'fake()->streetName() - Nama Jalan' },
            { value: 'fake()->buildingNumber()', label: 'fake()->buildingNumber() - Nomor Gedung / Rumah' },
            { value: 'fake()->secondaryAddress()', label: 'fake()->secondaryAddress() - Unit / Lt. / Blok' },
            { value: 'fake()->city()', label: 'fake()->city() - Kota' },
            { value: 'fake()->cityPrefix()', label: 'fake()->cityPrefix() - Prefix Kota (Kota, Kab)' },
            { value: 'fake()->citySuffix()', label: 'fake()->citySuffix() - Suffix Kota (Selatan, Barat)' },
            { value: 'fake()->state()', label: 'fake()->state() - Provinsi / Negara Bagian' },
            { value: 'fake()->country()', label: 'fake()->country() - Nama Negara' },
            { value: 'fake()->countryCode()', label: 'fake()->countryCode() - Kode Negara (ID, US, SG)' },
            { value: 'fake()->postcode()', label: 'fake()->postcode() - Kode Pos (5 Digit)' },
            { value: 'fake()->latitude()', label: 'fake()->latitude() - Latitude' },
            { value: 'fake()->longitude()', label: 'fake()->longitude() - Longitude' },
            { value: 'fake()->localCoordinates()', label: 'fake()->localCoordinates() - Koordinat [lat, long]' },
            { value: 'fake()->timezone()', label: 'fake()->timezone() - Zona Waktu (Asia/Jakarta)' },
        ],
    },
    {
        group: 'Text / Teks & Konten',
        options: [
            { value: 'fake()->word()', label: 'fake()->word() - Satu Kata' },
            { value: 'fake()->words(3, true)', label: 'fake()->words(3, true) - 3 Kata (String)' },
            { value: 'fake()->sentence()', label: 'fake()->sentence() - Satu Kalimat' },
            { value: 'fake()->sentences(3)', label: 'fake()->sentences(3) - 3 Kalimat (Array)' },
            { value: 'fake()->paragraph()', label: 'fake()->paragraph() - Satu Paragraf' },
            { value: 'fake()->paragraphs(3, true)', label: 'fake()->paragraphs(3, true) - 3 Paragraf Teks' },
            { value: 'fake()->text(200)', label: 'fake()->text(200) - Teks Deskripsi (200 Chars)' },
            { value: 'fake()->realText(200)', label: 'fake()->realText(200) - Teks Realistis Markov' },
            { value: 'fake()->randomLetter()', label: 'fake()->randomLetter() - Huruf Acak (a-z)' },
            { value: "fake()->lexify('????')", label: "fake()->lexify('????') - Pola Huruf (Lexify)" },
            { value: "fake()->regexify('[A-Z]{3}[0-9]{4}')", label: "fake()->regexify('[A-Z]{3}[0-9]{4}') - Regex Pattern" },
            { value: "fake()->asciify('***')", label: "fake()->asciify('***') - Karakter ASCII" },
            { value: 'fake()->emoji()', label: 'fake()->emoji() - Emoji Simbol' },
        ],
    },
    {
        group: 'Numbers / Angka & Format',
        options: [
            { value: 'fake()->numberBetween(1, 100)', label: 'fake()->numberBetween(1, 100) - Angka 1-100' },
            { value: 'fake()->numberBetween(18, 30)', label: 'fake()->numberBetween(18, 30) - Rentang Usia (18-30)' },
            { value: 'fake()->numberBetween(1000, 9999)', label: 'fake()->numberBetween(1000, 9999) - Angka 4 Digit' },
            { value: 'fake()->unique()->numberBetween(1, 1000)', label: 'fake()->unique()->numberBetween(1, 1000) - Angka Unik' },
            { value: 'fake()->randomNumber(5, true)', label: 'fake()->randomNumber(5, true) - ID Angka 5 Digit' },
            { value: 'fake()->randomDigit()', label: 'fake()->randomDigit() - Digit Tunggal (0-9)' },
            { value: 'fake()->randomFloat(2, 0, 1000)', label: 'fake()->randomFloat(2, 0, 1000) - Desimal 2 Angka (0-1000)' },
            { value: 'fake()->randomFloat(2, 1, 100)', label: 'fake()->randomFloat(2, 1, 100) - Desimal / Rate (1-100)' },
            { value: 'fake()->biasedNumberBetween(1, 10)', label: 'fake()->biasedNumberBetween(1, 10) - Biased Number' },
            { value: "fake()->numerify('###-####')", label: "fake()->numerify('###-####') - Format Angka (###-####)" },
            { value: "fake()->bothify('??-###')", label: "fake()->bothify('??-###') - Format Kombinasi (??-###)" },
        ],
    },
    {
        group: 'Date & Time / Waktu',
        options: [
            { value: 'fake()->date()', label: 'fake()->date() - Tanggal (Y-m-d)' },
            { value: 'fake()->time()', label: 'fake()->time() - Waktu / Jam (H:i:s)' },
            { value: 'fake()->year()', label: 'fake()->year() - Tahun (YYYY)' },
            { value: "fake()->dateTime()->format('Y-m-d H:i:s')", label: "fake()->dateTime()->format('Y-m-d H:i:s') - Tanggal & Jam" },
            { value: "fake()->dateTimeBetween('-1 year', 'now')", label: "fake()->dateTimeBetween('-1 year', 'now') - 1 Tahun Terakhir" },
            { value: "fake()->dateTimeBetween('-30 days', '+30 days')", label: "fake()->dateTimeBetween('-30 days', '+30 days') - Rentang +- 30 Hari" },
            { value: "fake()->dateTimeInInterval('-1 week', '+3 days')", label: "fake()->dateTimeInInterval('-1 week', '+3 days') - Interval Tanggal" },
            { value: 'fake()->dateTimeThisMonth()', label: 'fake()->dateTimeThisMonth() - Bulan Ini' },
            { value: 'fake()->dateTimeThisYear()', label: 'fake()->dateTimeThisYear() - Tahun Ini' },
            { value: 'fake()->dateTimeThisDecade()', label: 'fake()->dateTimeThisDecade() - Dekade Ini' },
            { value: 'fake()->dateTimeAD()', label: 'fake()->dateTimeAD() - DateTime Masehi' },
            { value: 'fake()->unixTime()', label: 'fake()->unixTime() - Unix Timestamp' },
            { value: 'fake()->iso8601()', label: 'fake()->iso8601() - Format ISO-8601' },
            { value: 'fake()->dayOfWeek()', label: 'fake()->dayOfWeek() - Nama Hari' },
            { value: 'fake()->dayOfMonth()', label: 'fake()->dayOfMonth() - Tanggal Bulan (1-31)' },
            { value: 'fake()->monthName()', label: 'fake()->monthName() - Nama Bulan' },
            { value: 'fake()->month()', label: 'fake()->month() - Nomor Bulan (01-12)' },
            { value: 'fake()->century()', label: 'fake()->century() - Abad (misal XX, XXI)' },
            { value: 'fake()->amPm()', label: 'fake()->amPm() - AM / PM' },
        ],
    },
    {
        group: 'Internet & Security / Internet',
        options: [
            { value: 'fake()->url()', label: 'fake()->url() - Web URL Lengkap' },
            { value: 'fake()->domainName()', label: 'fake()->domainName() - Domain Web' },
            { value: 'fake()->safeEmailDomain()', label: 'fake()->safeEmailDomain() - Domain Email Aman' },
            { value: 'fake()->tld()', label: 'fake()->tld() - TLD (.com, .id, .org)' },
            { value: 'fake()->ipv4()', label: 'fake()->ipv4() - IP Address v4' },
            { value: 'fake()->localIpv4()', label: 'fake()->localIpv4() - IP Lokal (192.168.x.x)' },
            { value: 'fake()->ipv6()', label: 'fake()->ipv6() - IP Address v6' },
            { value: 'fake()->macAddress()', label: 'fake()->macAddress() - MAC Address' },
            { value: 'fake()->slug()', label: 'fake()->slug() - Slug URL' },
            { value: 'fake()->uuid()', label: 'fake()->uuid() - UUID v4' },
            { value: 'fake()->password()', label: 'fake()->password() - Password Acak' },
            { value: 'fake()->userAgent()', label: 'fake()->userAgent() - User Agent Browser' },
            { value: 'fake()->chrome()', label: 'fake()->chrome() - User Agent Chrome' },
            { value: 'fake()->firefox()', label: 'fake()->firefox() - User Agent Firefox' },
            { value: 'fake()->safari()', label: 'fake()->safari() - User Agent Safari' },
        ],
    },
    {
        group: 'Company & Career / Perusahaan',
        options: [
            { value: 'fake()->company()', label: 'fake()->company() - Nama Perusahaan' },
            { value: 'fake()->companySuffix()', label: 'fake()->companySuffix() - Suffix (PT, Tbk, CV, Ltd)' },
            { value: 'fake()->jobTitle()', label: 'fake()->jobTitle() - Jabatan / Profesi' },
            { value: 'fake()->catchPhrase()', label: 'fake()->catchPhrase() - Slogan Bisnis / Tagline' },
            { value: 'fake()->bs()', label: 'fake()->bs() - Business Buzzwords' },
        ],
    },
    {
        group: 'Payment & Banking / Keuangan',
        options: [
            { value: 'fake()->creditCardNumber()', label: 'fake()->creditCardNumber() - Nomor Kartu Kredit' },
            { value: 'fake()->creditCardType()', label: 'fake()->creditCardType() - Jenis Kartu (Visa/Mastercard)' },
            { value: 'fake()->creditCardExpirationDate()', label: 'fake()->creditCardExpirationDate() - Expired Kartu Kredit' },
            { value: 'fake()->creditCardDetails()', label: 'fake()->creditCardDetails() - Detail Lengkap Kartu Kredit' },
            { value: 'fake()->bankAccountNumber()', label: 'fake()->bankAccountNumber() - Nomor Rekening Bank' },
            { value: 'fake()->swiftBicNumber()', label: 'fake()->swiftBicNumber() - Kode SWIFT / BIC' },
            { value: 'fake()->currencyCode()', label: 'fake()->currencyCode() - Kode Mata Uang (IDR, USD)' },
            { value: "fake()->iban('ID')", label: "fake()->iban('ID') - Nomor IBAN (ID)" },
        ],
    },
    {
        group: 'Files & Media / Berkas',
        options: [
            { value: 'fake()->mimeType()', label: 'fake()->mimeType() - MIME Type (application/json, image/png)' },
            { value: 'fake()->fileExtension()', label: 'fake()->fileExtension() - Ekstensi File (.jpg, .pdf, .json)' },
            { value: 'fake()->imageUrl(640, 480)', label: 'fake()->imageUrl(640, 480) - URL Gambar Placeholder' },
            { value: "fake()->imageUrl(640, 480, 'cats')", label: "fake()->imageUrl(640, 480, 'cats') - URL Gambar Kategori" },
        ],
    },
    {
        group: 'Colors / Warna',
        options: [
            { value: 'fake()->hexColor()', label: 'fake()->hexColor() - Hex Color (#ff5722)' },
            { value: 'fake()->safeHexColor()', label: 'fake()->safeHexColor() - Safe Hex Color' },
            { value: 'fake()->colorName()', label: 'fake()->colorName() - Nama Warna (Cyan, Crimson)' },
            { value: 'fake()->safeColorName()', label: 'fake()->safeColorName() - Safe Color Name' },
            { value: 'fake()->rgbColor()', label: 'fake()->rgbColor() - RGB Color (Array / String)' },
            { value: 'fake()->rgbCssColor()', label: 'fake()->rgbCssColor() - Format CSS rgb(r, g, b)' },
        ],
    },
    {
        group: 'Barcode & ISBN / Kode',
        options: [
            { value: 'fake()->ean13()', label: 'fake()->ean13() - Barcode EAN-13 (13 Digit)' },
            { value: 'fake()->ean8()', label: 'fake()->ean8() - Barcode EAN-8 (8 Digit)' },
            { value: 'fake()->isbn10()', label: 'fake()->isbn10() - ISBN-10 Buku' },
            { value: 'fake()->isbn13()', label: 'fake()->isbn13() - ISBN-13 Buku' },
        ],
    },
    {
        group: 'Misc & Hashes / Beragam',
        options: [
            { value: 'fake()->boolean(70)', label: 'fake()->boolean(70) - Boolean (70% True)' },
            { value: 'fake()->boolean()', label: 'fake()->boolean() - Boolean True/False' },
            { value: "fake()->randomElement(['active', 'pending', 'inactive'])", label: "fake()->randomElement([...]) - Pilihan Acak Element" },
            { value: "fake()->randomElements(['a', 'b', 'c'], 2)", label: "fake()->randomElements([...], 2) - Multi Pilihan Acak" },
            { value: 'fake()->md5()', label: 'fake()->md5() - Hash MD5' },
            { value: 'fake()->sha1()', label: 'fake()->sha1() - Hash SHA-1' },
            { value: 'fake()->sha256()', label: 'fake()->sha256() - Hash SHA-256' },
            { value: 'fake()->locale()', label: 'fake()->locale() - Locale Code (id_ID, en_US)' },
            { value: 'fake()->languageCode()', label: 'fake()->languageCode() - Kode Bahasa (id, en)' },
            { value: 'fake()->semver()', label: 'fake()->semver() - Versi Semantic (v1.2.3)' },
            { value: 'fake()->version()', label: 'fake()->version() - Version String' },
            { value: 'fake()->shuffle([1, 2, 3])', label: 'fake()->shuffle([1, 2, 3]) - Shuffle Array' },
            { value: "fake()->shuffleString('abc')", label: "fake()->shuffleString('abc') - Shuffle String" },
        ],
    },
    {
        group: 'Modifiers & Rules',
        options: [
            { value: 'fake()->unique()->email()', label: 'fake()->unique()->email() - Unique Modifier' },
            { value: 'fake()->optional(0.7)->phoneNumber()', label: 'fake()->optional(0.7)->phoneNumber() - 70% Ada, 30% Null' },
            { value: "fake()->optional(0.5, 'N/A')->word()", label: "fake()->optional(0.5, 'N/A')->word() - Default 'N/A'" },
            { value: 'fake()->valid(fn ($v) => $v > 10)->numberBetween(1, 100)', label: 'fake()->valid(fn ...)->... - Valid Filter Rule' },
        ],
    },
];

/**
 * Suggest best Faker rule based on field name
 */
export function suggestFakerMethod(fieldName: string): string {
    const key = fieldName.toLowerCase();

    if (key === 'email' || key.includes('email')) return 'fake()->unique()->safeEmail()';
    if (key === 'name' || key === 'nama' || key === 'full_name' || key === 'fullname') return 'fake()->name()';
    if (key === 'first_name' || key === 'firstname') return 'fake()->firstName()';
    if (key === 'last_name' || key === 'lastname') return 'fake()->lastName()';
    if (key === 'nik' || key.includes('ktp')) return 'fake()->nik()';
    if (key === 'ssn') return 'fake()->ssn()';
    if (key === 'gender' || key === 'jenis_kelamin' || key === 'sex') return 'fake()->gender()';
    if (key === 'phone' || key.includes('telepon') || key.includes('phone') || key.includes('hp') || key.includes('mobile')) return 'fake()->phoneNumber()';
    if (key === 'address' || key.includes('alamat') || key.includes('address')) return 'fake()->address()';
    if (key === 'street' || key.includes('jalan')) return 'fake()->streetAddress()';
    if (key === 'city' || key.includes('kota') || key.includes('city')) return 'fake()->city()';
    if (key === 'state' || key.includes('provinsi') || key.includes('state')) return 'fake()->state()';
    if (key === 'country' || key.includes('negara') || key.includes('country')) return 'fake()->country()';
    if (key === 'postcode' || key === 'zip' || key.includes('pos')) return 'fake()->postcode()';
    if (key === 'latitude' || key === 'lat') return 'fake()->latitude()';
    if (key === 'longitude' || key === 'lng' || key === 'lon') return 'fake()->longitude()';
    if (key === 'timezone' || key === 'zona_waktu') return 'fake()->timezone()';
    if (key === 'bio' || key === 'description' || key.includes('deskripsi') || key.includes('about') || key.includes('notes')) return 'fake()->paragraph()';
    if (key === 'age' || key === 'umur' || key.includes('usia')) return 'fake()->numberBetween(18, 30)';
    if (key === 'id' || key === 'uuid' || key.endsWith('_uuid')) return 'fake()->uuid()';
    if (key.endsWith('_id') || key === 'user_id' || key === 'item_id') return 'fake()->numberBetween(1, 100)';
    if (key === 'url' || key.includes('website') || key.includes('link')) return 'fake()->url()';
    if (key === 'slug') return 'fake()->slug()';
    if (key === 'image' || key.includes('foto') || key.includes('avatar') || key.includes('picture')) return 'fake()->imageUrl(640, 480)';
    if (key.includes('created_at') || key.includes('updated_at') || key.includes('accessed_at') || key.includes('datetime')) return "fake()->dateTime()->format('Y-m-d H:i:s')";
    if (key.includes('date') || key.includes('tanggal') || key.includes('birth')) return 'fake()->date()';
    if (key.includes('time') || key.includes('jam')) return 'fake()->time()';
    if (key === 'is_active' || key === 'is_enabled' || key === 'flag' || key === 'active_flag') return "fake()->randomElement([0, 1])";
    if (key.includes('is_') || key.includes('active') || key.includes('status_enabled')) return 'fake()->boolean(70)';
    if (key === 'kode' || key.includes('kode_') || key === 'code' || key.includes('code_')) return "fake()->bothify('KD-#####')";
    if (key === 'status' || key.includes('status_akreditasi') || key.includes('akreditasi')) return "fake()->randomElement(['TERAKREDITASI UNGGUL', 'BAIK SEKALI', 'BAIK', 'AKTIF'])";
    if (key.includes('jenjang')) return "fake()->randomElement(['D3', 'S1', 'S2', 'S3'])";
    if (key.includes('fakultas')) return "fake()->randomElement(['TEKNIK', 'EKONOMI & BISNIS', 'ILMU KOMPUTER', 'KEDOKTERAN', 'HUKUM'])";
    if (key.includes('program_studi') || key.includes('prodi') || key.includes('kejuruan')) return "fake()->randomElement(['Teknik Informatika', 'Sistem Informasi', 'Teknik Elektro', 'Manajemen', 'Akuntansi'])";
    if (key.includes('company') || key.includes('perusahaan') || key.includes('instansi')) return 'fake()->company()';
    if (key.includes('job') || key.includes('pekerjaan') || key.includes('jabatan') || key.includes('role')) return 'fake()->jobTitle()';
    if (key.includes('username') || key.includes('user_name')) return 'fake()->userName()';
    if (key.includes('password') || key.includes('pass')) return 'fake()->password()';
    if (key.includes('ip') || key.includes('ip_address')) return 'fake()->ipv4()';
    if (key.includes('mac') || key.includes('mac_address')) return 'fake()->macAddress()';
    if (key.includes('price') || key.includes('harga') || key.includes('amount') || key.includes('total')) return 'fake()->randomFloat(2, 10, 1000)';
    if (key.includes('color') || key.includes('warna')) return 'fake()->hexColor()';
    if (key.includes('credit_card') || key.includes('card_number')) return 'fake()->creditCardNumber()';
    if (key.includes('bank') || key.includes('rekening')) return 'fake()->bankAccountNumber()';
    if (key.includes('currency') || key.includes('mata_uang')) return 'fake()->currencyCode()';
    if (key.includes('version') || key.includes('versi')) return 'fake()->semver()';

    return 'fake()->word()';
}

/**
 * Generate evaluated sample fake value from a given Faker rule string in JS
 */
export function evaluateFakerRule(rule: string, itemIndex = 0): unknown {
    const names = ['Ahmad Dahlan', 'Siti Rahma', 'Budi Santoso', 'Dewi Lestari', 'Eko Prasetyo', 'Fauzan Hakim', 'Rina Anggraini', 'Agus Setiawan', 'Tri Wahyuni', 'Hendra Gunawan'];
    const maleFirstNames = ['Ahmad', 'Budi', 'Eko', 'Fauzan', 'Agus', 'Hendra', 'Rizky', 'Bambang'];
    const femaleFirstNames = ['Siti', 'Dewi', 'Rina', 'Tri', 'Putri', 'Nurul', 'Indah', 'Fitri'];
    const lastNames = ['Dahlan', 'Rahma', 'Santoso', 'Lestari', 'Prasetyo', 'Hakim', 'Anggraini', 'Setiawan', 'Wahyuni', 'Gunawan'];
    const titles = ['Mr.', 'Mrs.', 'Ms.', 'Dr.', 'Prof.'];
    const prefixes = ['Bpk.', 'Ibu', 'Dr.', 'Drs.', 'Ir.'];
    const suffixes = ['S.Kom', 'S.T.', 'M.Kom', 'Jr.', 'PhD', 'S.E.'];
    const cities = ['Jakarta', 'Surabaya', 'Bandung', 'Yogyakarta', 'Semarang', 'Medan', 'Makassar', 'Denpasar', 'Palembang', 'Balikpapan'];
    const streetNames = ['Sudirman', 'Gatot Subroto', 'Thamrin', 'Diponegoro', 'Malioboro', 'Asia Afrika', 'Riau', 'Pahlawan'];
    const states = ['DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'D.I. Yogyakarta', 'Jawa Timur', 'Bali', 'Sumatera Utara', 'Sulawesi Selatan'];
    const countries = ['Indonesia', 'Malaysia', 'Singapore', 'Japan', 'Australia', 'United Kingdom', 'Germany', 'United States'];
    const countryCodes = ['ID', 'MY', 'SG', 'JP', 'AU', 'GB', 'DE', 'US'];
    const timezones = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'Asia/Singapore', 'Asia/Tokyo', 'UTC'];
    const companies = ['PT Nusantara Media Digital', 'PT Inovasi Karya Bangsa', 'PT Sinar Abadi Gemilang', 'PT Tech Globalindo Perkasa', 'PT Sentra Kreatif Asia'];
    const companySuffixes = ['PT', 'Tbk', 'CV', 'Ltd', 'Corp'];
    const jobTitles = ['Lead Software Engineer', 'Senior Product Manager', 'Data Scientist', 'UI/UX Designer', 'DevOps Specialist', 'QA Engineer', 'Solutions Architect'];
    const catchPhrases = ['Seamless multi-channel customer synergy', 'Innovating scalable microservice gateways', 'Empowering next-gen cloud architectures', 'Optimized data-driven mock delivery'];
    const bsWords = ['aggregate enterprise deliverables', 'harness synergistic web-readiness', 'leverage scalable infrastructures', 'transform frictionless models'];
    const colorNames = ['Amber', 'Cyan', 'Emerald', 'Indigo', 'Rose', 'Violet', 'Teal', 'Sky'];
    const hexColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6'];
    const mimeTypes = ['application/json', 'image/png', 'image/jpeg', 'application/pdf', 'text/html', 'application/xml'];
    const fileExtensions = ['json', 'png', 'jpg', 'pdf', 'csv', 'txt'];
    const currencies = ['IDR', 'USD', 'EUR', 'SGD', 'JPY', 'GBP', 'AUD'];
    const creditCardTypes = ['Visa', 'MasterCard', 'American Express', 'JCB'];
    const emojis = ['🚀', '⚡', '🔥', '✨', '🎯', '💡', '🌟', '💻'];

    // Modifiers handling
    if (rule.includes('optional(0.7)')) {
        if (Math.random() < 0.3) return null;
    }
    if (rule.includes('optional(0.5')) {
        if (Math.random() < 0.5) return 'N/A';
    }

    // Direct Constants & Nulls
    if (rule === 'null' || rule === 'NULL') return null;
    if (rule === "'success'" || rule === '"success"' || rule === 'success') return 'success';

    // UUIDs
    if (rule.includes('Str::uuid()') || rule.includes('uuid()')) {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        });
    }

    // Numerify with custom pattern (e.g. '###' -> '482', '4.1.##.###' -> '4.1.37.215')
    if (rule.includes('numerify')) {
        const m = rule.match(/numerify\(['"](.*?)['"]\)/);
        const pattern = m ? m[1] : '###';
        return pattern.replace(/#/g, () => Math.floor(Math.random() * 10).toString());
    }

    // Sentences
    if (rule.includes('sentence(3)')) return ['Quia voluptatem et.', 'Keterangan tagihan semester.', 'Informasi tagihan aktif.'][itemIndex % 3];
    if (rule.includes('sentences(3)')) return ['Request dialihkan ke mock gateway.', 'Response schema divalidasi sesuai standar JSON Schema Draft-07.', 'Data dummy digenerate menggunakan Laravel Faker.'];
    if (rule.includes('sentence()') || rule.includes('sentence(')) return `Pemberitahuan informasi log dan payload mock API ke-${itemIndex + 1}.`;

    // Words & Text
    if (rule.includes('words(3, true)')) return 'gateway fast mock';
    if (rule.includes('word()')) return ['voluptas', 'spp', 'tagihan', 'ukt'][itemIndex % 4];

function formatIsoWithTz(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}+00:00`;
}

    // Dates with ISO-8601 string formatting
    if (rule.includes('$created = fake()->dateTimeBetween') || (rule.includes('dateTimeBetween') && rule.includes('-2 years'))) {
        const pastDate = new Date(Date.now() - (itemIndex * 86400000 + 200 * 86400000 + 3600000 * 5));
        return formatIsoWithTz(pastDate);
    }
    if (rule.includes('dateTimeBetween($created') || (rule.includes('dateTimeBetween') && rule.includes("'now'"))) {
        const recentDate = new Date(Date.now() - (itemIndex * 86400000 + 30 * 86400000 + 3600000 * 2));
        return formatIsoWithTz(recentDate);
    }

    // Person
    if (rule.includes('firstNameMale()')) return maleFirstNames[(itemIndex + Math.floor(Math.random() * maleFirstNames.length)) % maleFirstNames.length];
    if (rule.includes('firstNameFemale()')) return femaleFirstNames[(itemIndex + Math.floor(Math.random() * femaleFirstNames.length)) % femaleFirstNames.length];
    if (rule.includes("name('female')")) return `${femaleFirstNames[itemIndex % femaleFirstNames.length]} ${lastNames[itemIndex % lastNames.length]}`;
    if (rule.includes('firstName()')) return maleFirstNames[(itemIndex + Math.floor(Math.random() * maleFirstNames.length)) % maleFirstNames.length];
    if (rule.includes('lastName()')) return lastNames[(itemIndex + Math.floor(Math.random() * lastNames.length)) % lastNames.length];
    if (rule.includes('title()')) return titles[(itemIndex + Math.floor(Math.random() * titles.length)) % titles.length];
    if (rule.includes('prefix()')) return prefixes[(itemIndex + Math.floor(Math.random() * prefixes.length)) % prefixes.length];
    if (rule.includes('suffix()')) return suffixes[(itemIndex + Math.floor(Math.random() * suffixes.length)) % suffixes.length];
    if (rule.includes('gender()')) return itemIndex % 2 === 0 ? 'male' : 'female';
    if (rule.includes('nik()')) return `3171${Math.floor(100000000000 + Math.random() * 900000000000)}`;
    if (rule.includes('ssn()')) return `${Math.floor(100 + Math.random() * 899)}-${Math.floor(10 + Math.random() * 89)}-${Math.floor(1000 + Math.random() * 8999)}`;
    if (rule.includes('userName()')) return `user_${maleFirstNames[itemIndex % maleFirstNames.length].toLowerCase()}_${itemIndex + 1}`;
    if (rule.includes('name()')) return names[(itemIndex + Math.floor(Math.random() * names.length)) % names.length];

    // Contact
    if (rule.includes('e164PhoneNumber()')) return `+628${Math.floor(100000000 + Math.random() * 899999999)}`;
    if (rule.includes('phoneNumber()')) return `08${Math.floor(Math.random() * 89 + 10)}123456${(itemIndex + 10).toString().slice(-2)}`;
    if (rule.includes('companyEmail()')) {
        const u = maleFirstNames[itemIndex % maleFirstNames.length].toLowerCase();
        return `${u}@techglobalindo.co.id`;
    }
    if (rule.includes('freeEmail()')) {
        const u = maleFirstNames[itemIndex % maleFirstNames.length].toLowerCase();
        return `${u}${itemIndex + 1}@gmail.com`;
    }
    if (rule.includes('safeEmail()') || rule.includes('email()')) {
        const u = maleFirstNames[itemIndex % maleFirstNames.length].toLowerCase();
        return `${u}${itemIndex + 1}_${Math.floor(Math.random() * 899 + 100)}@example.com`;
    }

    // Address
    if (rule.includes('streetAddress()')) return `Jl. ${streetNames[itemIndex % streetNames.length]} No. ${itemIndex * 7 + 15}`;
    if (rule.includes('streetName()')) return `Jl. ${streetNames[itemIndex % streetNames.length]}`;
    if (rule.includes('buildingNumber()')) return `${itemIndex * 3 + 12}`;
    if (rule.includes('secondaryAddress()')) return `Lantai ${itemIndex + 2}, Unit ${itemIndex + 101}`;
    if (rule.includes('cityPrefix()')) return 'Kota';
    if (rule.includes('citySuffix()')) return 'Selatan';
    if (rule.includes('city()')) return cities[itemIndex % cities.length];
    if (rule.includes('state()')) return states[itemIndex % states.length];
    if (rule.includes('countryCode()')) return countryCodes[itemIndex % countryCodes.length];
    if (rule.includes('country()')) return countries[itemIndex % countries.length];
    if (rule.includes('postcode()')) return `${55200 + itemIndex}`;
    if (rule.includes('latitude()')) return parseFloat((-6.2088 + (Math.random() * 0.1 - 0.05)).toFixed(6));
    if (rule.includes('longitude()')) return parseFloat((106.8456 + (Math.random() * 0.1 - 0.05)).toFixed(6));
    if (rule.includes('localCoordinates()')) return { latitude: parseFloat((-6.2088).toFixed(6)), longitude: parseFloat((106.8456).toFixed(6)) };
    if (rule.includes('timezone()')) return timezones[itemIndex % timezones.length];
    if (rule.includes('address()')) return `Jl. ${streetNames[itemIndex % streetNames.length]} No. ${itemIndex + 10}, ${cities[itemIndex % cities.length]}, ${states[itemIndex % states.length]}`;

    // Text & Content
    if (rule.includes('words(3, true)')) return 'gateway fast mock';
    if (rule.includes('word()')) return 'shorturl';
    if (rule.includes('sentences(3)')) return ['Request dialihkan ke mock gateway.', 'Response schema divalidasi sesuai standar JSON Schema Draft-07.', 'Data dummy digenerate menggunakan Laravel Faker.'];
    if (rule.includes('sentence()')) return `Pemberitahuan informasi log dan payload mock API ke-${itemIndex + 1}.`;
    if (rule.includes('paragraphs(3, true)')) return `Paragraf 1 informasi gateway mock URL.\n\nParagraf 2 validasi schema request dan response payload.\n\nParagraf 3 sinkronisasi endpoint dan status code.`;
    if (rule.includes('paragraph()')) return `Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.`;
    if (rule.includes('realText(200)')) return `Implementasi synthetic mock data pada short-url gateway memungkinkan simulasi endpoint API dengan struktur JSON schema yang konsisten dan performa respons cepat.`;
    if (rule.includes('text(200)')) return `Deskripsi lengkap entitas data ${itemIndex + 1} dengan integrasi gateway short-url terverifikasi dan faker expression.`;
    if (rule.includes('randomLetter()')) return String.fromCharCode(97 + (itemIndex % 26));
    if (rule.includes('lexify')) return 'ABCD';
    if (rule.includes('regexify')) return `INV-${2026}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (rule.includes('asciify')) return '***';
    if (rule.includes('emoji()')) return emojis[itemIndex % emojis.length];

    // Numbers
    if (rule.includes('numberBetween(18, 30)')) return Math.floor(Math.random() * (30 - 18 + 1)) + 18;
    if (rule.includes('numberBetween(1000, 9999)')) return Math.floor(Math.random() * 9000) + 1000;
    if (rule.includes('numberBetween(1, 100)')) return Math.floor(Math.random() * 100) + 1;
    if (rule.includes('randomNumber(5, true)')) return Math.floor(Math.random() * 90000) + 10000;
    if (rule.includes('randomDigit()')) return Math.floor(Math.random() * 10);
    if (rule.includes('randomFloat(2, 1, 100)')) return parseFloat((Math.random() * 99 + 1).toFixed(2));
    if (rule.includes('randomFloat')) return parseFloat((Math.random() * 500 + 25).toFixed(2));
    if (rule.includes('biasedNumberBetween')) return Math.floor(Math.random() * 5) + 1;
    if (rule.includes('numerify')) return `${Math.floor(100 + Math.random() * 899)}-${Math.floor(1000 + Math.random() * 8999)}`;
    if (rule.includes('bothify')) return `ID-${Math.floor(100 + Math.random() * 899)}`;

    // Date & Time
    if (rule.includes('year()')) return 2026;
    if (rule.includes('date()') || rule.includes("date('Y-m-d')")) return new Date().toISOString().split('T')[0];
    if (rule.includes('time()') || rule.includes("time('H:i:s')")) return '12:00:00';
    if (rule.includes('dateTimeThisMonth()') || rule.includes('dateTimeThisYear()') || rule.includes('dateTimeThisDecade()') || rule.includes('dateTimeBetween') || rule.includes('dateTimeInInterval') || rule.includes('dateTimeAD') || rule.includes('dateTime')) {
        const d = new Date(Date.now() - itemIndex * 3600 * 1000);
        return d.toISOString().replace('T', ' ').slice(0, 19);
    }
    if (rule.includes('unixTime()')) return Math.floor(Date.now() / 1000);
    if (rule.includes('iso8601()')) return new Date().toISOString();
    if (rule.includes('dayOfWeek()')) return 'Friday';
    if (rule.includes('dayOfMonth()')) return new Date().getDate();
    if (rule.includes('monthName()')) return 'October';
    if (rule.includes('month()')) return '10';
    if (rule.includes('century()')) return 'XXI';
    if (rule.includes('amPm()')) return 'PM';

    // Internet & Security
    if (rule.includes('url()')) return `https://api.shorturl.local/items/${itemIndex + 1}`;
    if (rule.includes('domainName()')) return 'shorturl.local';
    if (rule.includes('safeEmailDomain()')) return 'example.com';
    if (rule.includes('tld()')) return 'id';
    if (rule.includes('localIpv4()')) return `192.168.1.${itemIndex + 10}`;
    if (rule.includes('ipv4()')) return `103.245.38.${itemIndex + 12}`;
    if (rule.includes('ipv6()')) return '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
    if (rule.includes('macAddress()')) return '00:1B:44:11:3A:B7';
    if (rule.includes('slug()')) return `item-gateway-mock-${itemIndex + 1}`;
    if (rule.includes('uuid()')) {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        });
    }
    if (rule.includes('password()')) return 'Secret@Pass2026!';
    if (rule.includes('chrome()')) return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';
    if (rule.includes('firefox()')) return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:130.0) Gecko/20100101 Firefox/130.0';
    if (rule.includes('safari()')) return 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
    if (rule.includes('userAgent()')) return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)';

    // Company & Career
    if (rule.includes('companySuffix()')) return companySuffixes[itemIndex % companySuffixes.length];
    if (rule.includes('catchPhrase()')) return catchPhrases[itemIndex % catchPhrases.length];
    if (rule.includes('bs()')) return bsWords[itemIndex % bsWords.length];
    if (rule.includes('company()')) return companies[itemIndex % companies.length];
    if (rule.includes('jobTitle()')) return jobTitles[itemIndex % jobTitles.length];

    // Payment & Banking
    if (rule.includes('creditCardNumber()')) return `4532${Math.floor(100000000000 + Math.random() * 900000000000)}`;
    if (rule.includes('creditCardType()')) return creditCardTypes[itemIndex % creditCardTypes.length];
    if (rule.includes('creditCardExpirationDate()')) return '12/28';
    if (rule.includes('creditCardDetails()')) {
        return {
            type: creditCardTypes[itemIndex % creditCardTypes.length],
            number: `4532${Math.floor(100000000000 + Math.random() * 900000000000)}`,
            name: names[itemIndex % names.length],
            expiration: '12/28',
        };
    }
    if (rule.includes('bankAccountNumber()')) return `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    if (rule.includes('swiftBicNumber()')) return 'BCAIDJA';
    if (rule.includes('currencyCode()')) return currencies[itemIndex % currencies.length];
    if (rule.includes('iban')) return `ID59BCA000${Math.floor(1000000000 + Math.random() * 9000000000)}`;

    // Files & Media
    if (rule.includes('mimeType()')) return mimeTypes[itemIndex % mimeTypes.length];
    if (rule.includes('fileExtension()')) return fileExtensions[itemIndex % fileExtensions.length];
    if (rule.includes('imageUrl(')) return `https://picsum.photos/640/480?random=${itemIndex + 1}`;

    // Colors
    if (rule.includes('hexColor()') || rule.includes('safeHexColor()')) return hexColors[itemIndex % hexColors.length];
    if (rule.includes('colorName()') || rule.includes('safeColorName()')) return colorNames[itemIndex % colorNames.length];
    if (rule.includes('rgbCssColor()')) return 'rgb(59, 130, 246)';
    if (rule.includes('rgbColor()')) return [59, 130, 246];

    // Barcode & ISBN
    if (rule.includes('ean13()')) return '8991234567890';
    if (rule.includes('ean8()')) return '89912345';
    if (rule.includes('isbn10()')) return '0-306-40615-2';
    if (rule.includes('isbn13()')) return '978-0-306-40615-7';

    // Misc & Hashes
    if (rule.includes('boolean(70)')) return Math.random() < 0.7;
    if (rule.includes('boolean()')) return Math.random() > 0.5;
    if (rule.includes('randomElements')) return ['active', 'verified'];
    if (rule.includes('randomElement')) return ['active', 'pending', 'inactive'][itemIndex % 3];
    if (rule.includes('shuffleString')) return 'bca';
    if (rule.includes('shuffle')) return [2, 3, 1];
    if (rule.includes('md5()')) return 'c4ca4238a0b923820dcc509a6f75849b';
    if (rule.includes('sha1()')) return '356a192b7913b04c54574d18c28d46e6395428ab';
    if (rule.includes('sha256()')) return '6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b';
    if (rule.includes('locale()')) return 'id_ID';
    if (rule.includes('languageCode()')) return 'id';
    if (rule.includes('semver()') || rule.includes('version()')) return `v1.${itemIndex + 1}.0`;

    return `Sample ${itemIndex + 1}`;
}

/**
 * Generate formatted PHP Laravel Faker array code string
 */
export function generatePhpArrayCode(
    fields: FakerFieldRule[],
    arrayCounts: Record<string, number> = {},
    targetArrays?: string[] | Array<{ key: string; parent?: string | null; range?: string; level?: number; var?: string }>
): string {
    const fieldsByParent = new Map<string | null, FakerFieldRule[]>();
    for (const f of fields) {
        const pk = f.parentKey?.trim() || null;
        if (!fieldsByParent.has(pk)) {
            fieldsByParent.set(pk, []);
        }
        fieldsByParent.get(pk)!.push(f);
    }

    // Discover or normalize target arrays
    const rawTargets: Array<{ key: string; parent?: string | null; range?: string; level?: number; var?: string }> = [];
    if (targetArrays && targetArrays.length > 0) {
        let prevKey: string | null = null;
        targetArrays.forEach((item, index) => {
            if (typeof item === 'string') {
                const level = index;
                const range = level === 0 ? `1, ${arrayCounts[item] ?? 10}` : (level === 1 ? '1, fake()->numberBetween(2, 4)' : '1, fake()->numberBetween(1, 3)');
                const v = level === 0 ? '' : (level === 1 ? '$i' : (level === 2 ? '$ke' : '$item'));
                rawTargets.push({
                    key: item,
                    parent: index === 0 ? null : prevKey,
                    level,
                    range,
                    var: v,
                });
                prevKey = item;
            } else {
                rawTargets.push({
                    key: item.key,
                    parent: item.parent !== undefined ? item.parent : (index === 0 ? null : prevKey),
                    level: item.level ?? index,
                    range: item.range ?? (index === 0 ? `1, ${arrayCounts[item.key] ?? 10}` : (index === 1 ? '1, fake()->numberBetween(2, 4)' : '1, fake()->numberBetween(1, 3)')),
                    var: item.var ?? (index === 0 ? '' : (index === 1 ? '$i' : (index === 2 ? '$ke' : '$item'))),
                });
                prevKey = item.key;
            }
        });
    } else {
        const discoveredKeys: string[] = [];
        for (const f of fields) {
            const pk = f.parentKey?.trim();
            if (pk && !discoveredKeys.includes(pk)) {
                discoveredKeys.push(pk);
            }
        }

        let prevKey: string | null = null;
        discoveredKeys.forEach((key, index) => {
            const level = index;
            const count = arrayCounts[key] ?? (level === 0 ? 10 : 2);
            const range = level === 0 ? `1, ${count}` : (level === 1 ? '1, fake()->numberBetween(2, 4)' : '1, fake()->numberBetween(1, 3)');
            const v = level === 0 ? '' : (level === 1 ? '$i' : (level === 2 ? '$ke' : '$item'));
            rawTargets.push({
                key,
                parent: index === 0 ? null : prevKey,
                level,
                range,
                var: v,
            });
            prevKey = key;
        });
    }

    if (rawTargets.length === 0) {
        const lines = fields.map((f) => `    '${f.key}' => ${f.fakerMethod},`);
        return `[\n${lines.join('\n')}\n]`;
    }

    const targetsByKey = new Map(rawTargets.map((t) => [t.key, t]));
    const childrenByParent = new Map<string | null, string[]>();
    for (const t of rawTargets) {
        const p = t.parent || null;
        if (!childrenByParent.has(p)) {
            childrenByParent.set(p, []);
        }
        childrenByParent.get(p)!.push(t.key);
    }

    const renderLevel = (currentParent: string | null, indentSpaces: number): string[] => {
        const lines: string[] = [];
        const pad = ' '.repeat(indentSpaces);
        const currFields = fieldsByParent.get(currentParent) || [];

        let maxKeyLen = 0;
        for (const f of currFields) {
            if (f.key.length > maxKeyLen) {
                maxKeyLen = f.key.length;
            }
        }

        for (const f of currFields) {
            const paddedKey = `'${f.key}'`.padEnd(Math.max(15, maxKeyLen + 2));
            lines.push(`${pad}${paddedKey} => ${f.fakerMethod},`);
        }

        const childTargets = childrenByParent.get(currentParent) || [];
        for (const targetKey of childTargets) {
            const target = targetsByKey.get(targetKey)!;
            const level = target.level ?? 0;
            const range = target.range || `1, ${arrayCounts[targetKey] ?? 10}`;
            const v = target.var || '';
            const fnSig = v !== '' ? `fn (${v}) => [` : 'fn () => [';

            if (level > 0) {
                lines.push('');
                lines.push(`${pad}// loop level ${level}`);
            }

            const childLines = renderLevel(targetKey, indentSpaces + 4);
            const inner = childLines.join('\n');
            const targetPadKey = level === 0 ? `'${targetKey}'`.padEnd(Math.max(15, maxKeyLen + 2)) : `'${targetKey}'`;
            lines.push(`${pad}${targetPadKey} => collect(range(${range}))->map(${fnSig}\n${inner}\n${pad}])->all(),`);
        }

        return lines;
    };

    const rootLines = renderLevel(null, 4);
    return `[\n${rootLines.join('\n')}\n]`;
}

/**
 * Generate sample Mock object or array of objects from Faker field rules
 */
export function generateMockFromFields(
    fields: FakerFieldRule[],
    isArray = true,
    count = 3
): unknown {
    if (isArray) {
        const list: Record<string, unknown>[] = [];
        for (let i = 0; i < count; i++) {
            const row: Record<string, unknown> = {};
            for (const f of fields) {
                row[f.key] = evaluateFakerRule(f.fakerMethod, i);
            }
            list.push(row);
        }
        return list;
    }

    const row: Record<string, unknown> = {};
    for (const f of fields) {
        row[f.key] = evaluateFakerRule(f.fakerMethod, 0);
    }
    return row;
}

/**
 * Suggest best Faker rule based on field key and sample value / JSON schema property
 */
export function suggestFakerMethodForValue(
    fieldName: string,
    sampleValue?: unknown,
    propSchema?: unknown,
    parentKey?: string
): string {
    const key = fieldName.toLowerCase();
    const schemaObj = (typeof propSchema === 'object' && propSchema !== null) ? (propSchema as Record<string, unknown>) : null;

    if (key === 'status' && !parentKey) return "fake()->boolean(90) ? 'success' : 'error'";
    if (key === 'status' && parentKey === 'cicilan') return "fake()->randomElement(['lunas', 'belum_lunas', 'terlambat'])";

    // Direct Schema format / type checks
    if (schemaObj?.format === 'uuid') return '(string) Str::uuid7()';
    if (schemaObj?.type === 'null') return 'null';
    if (schemaObj?.format === 'date-time' || schemaObj?.format === 'date') {
        if (key.includes('update') || key.includes('modified') || key.includes('edit')) {
            return "fake()->dateTimeBetween('-6 months', 'now')->format('Y-m-d\\TH:i:s.u\\Z')";
        }
        return "fake()->dateTimeBetween('-2 years', '-6 months')->format('Y-m-d\\TH:i:s.u\\Z')";
    }

    // Explicit Key rules
    if (key === 'id') return '(string) Str::uuid7()';
    if (key === 'uuid' || key.endsWith('_uuid')) return '(string) Str::uuid7()';
    if (typeof sampleValue === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sampleValue)) {
        return '(string) Str::uuid7()';
    }

    if (key === 'kode' || key === 'code') return "$kode = strtoupper(fake()->unique()->lexify('???'))";
    if (key === 'keterangan' || key === 'keterangan_tagihan') return 'strtolower($kode)';
    if (key.includes('deleted_at') || sampleValue === null) return 'null';
    if (key.includes('created_at') || key.includes('created_date')) return "fake()->dateTimeBetween('-2 years', '-6 months')->format('Y-m-d\\TH:i:s.u\\Z')";
    if (key.includes('updated_at') || key.includes('modified_at')) return "fake()->dateTimeBetween('-6 months', 'now')->format('Y-m-d\\TH:i:s.u\\Z')";

    if (key === 'jenis_tagihan' || key === 'jenis' || key.includes('jenis_tagihan')) return "fake()->randomElement(['Perkuliahan', 'Registrasi', 'Wisuda', 'KKN', 'Praktikum', 'Asrama'])";
    if (key === 'account_id') return '$kode';

    if (key === 'nama' && parentKey === 'komponen') return "'Komponen ' . $i . ' ' . fake()->word()";
    if (key === 'nominal' && parentKey === 'komponen') return 'fake()->numberBetween(1, 50) * 100000';
    if (key === 'nominal' && parentKey === 'cicilan') return 'fake()->numberBetween(1, 20) * 100000';
    if (key === 'cicilan_ke') return '$ke';
    if (key === 'jatuh_tempo') return "fake()->dateTimeBetween('now', '+1 year')->format('Y-m-d')";

    if (key === 'is_active' || key === 'is_enabled' || key === 'flag' || key === 'active_flag') return "fake()->randomElement([0, 1])";
    if (sampleValue === 0 || sampleValue === 1) return "fake()->randomElement([0, 1])";
    if (typeof sampleValue === 'boolean') return "fake()->boolean(70)";

    if (key === 'nama_program_studi' || key === 'nama_program_studi_inggris') return 'fake()->words(3, true)';
    if (key === 'nama_fakultas') return 'fake()->word()';
    if (key === 'nama_jenjang_pendidikan' || key === 'jenjang') return "'S1'";
    if (key === 'idkejuruan') return 'fake()->sentence()';

    if (key === 'email' || key.includes('email')) return 'fake()->unique()->safeEmail()';
    if (key === 'name' || key === 'nama' || key === 'full_name') return 'fake()->name()';
    if (key === 'first_name' || key === 'firstname') return 'fake()->firstName()';
    if (key === 'last_name' || key === 'lastname') return 'fake()->lastName()';
    if (key === 'phone' || key.includes('phone') || key.includes('telepon')) return 'fake()->phoneNumber()';
    if (key === 'address' || key.includes('alamat') || key.includes('address')) return 'fake()->address()';
    if (key === 'bio' || key.includes('deskripsi') || key.includes('description') || key.includes('notes')) return 'fake()->paragraph()';
    if (key === 'age' || key === 'umur') return 'fake()->numberBetween(18, 30)';
    if (key === 'url' || key.includes('link')) return 'fake()->url()';

    if (typeof sampleValue === 'number') {
        if (Number.isInteger(sampleValue)) {
            return key.endsWith('_id') || key === 'id' ? 'fake()->numberBetween(1, 100)' : 'fake()->numberBetween(1, 1000)';
        }
        return 'fake()->randomFloat(2, 1, 100)';
    }

    return suggestFakerMethod(key);
}

/**
 * Check if the given object is a JSON Schema
 */
export function isJsonSchema(data: unknown): boolean {
    if (typeof data !== 'object' || data === null) return false;
    const obj = data as Record<string, unknown>;
    return (
        '$schema' in obj ||
        'properties' in obj ||
        ('type' in obj && (obj.type === 'object' || obj.type === 'array' || obj.type === 'string' || obj.type === 'integer' || obj.type === 'number' || obj.type === 'boolean' || obj.type === 'null'))
    );
}

/**
 * Recursively extract all unique primitive leaf fields from any nested JSON structure or JSON Schema
 */
export function extractAllLeafFields(
    data: unknown,
    results: Map<string, FakerFieldRule> = new Map(),
    parentKey = '',
    depth = 0
): FakerFieldRule[] {
    if (data === null || data === undefined) return Array.from(results.values());

    if (isJsonSchema(data)) {
        const schema = data as Record<string, unknown>;
        if (schema.type === 'object' || schema.properties) {
            const props = (schema.properties as Record<string, unknown>) || {};
            for (const [key, propVal] of Object.entries(props)) {
                const p = (propVal as Record<string, unknown>) || {};
                if (p.type === 'object' || p.properties) {
                    extractAllLeafFields(p, results, parentKey ? `${parentKey}.${key}` : key, depth + 1);
                } else if (p.type === 'array' || p.items) {
                    extractAllLeafFields(p.items, results, key, depth + 1);
                } else {
                    const uniqueKey = parentKey ? `${parentKey}.${key}` : key;
                    if (!results.has(uniqueKey)) {
                        results.set(uniqueKey, {
                            key,
                            fakerMethod: suggestFakerMethodForValue(key, undefined, p, parentKey),
                            parentKey: parentKey || undefined,
                            isArrayItem: parentKey !== '',
                            depth,
                        });
                    }
                }
            }
            return Array.from(results.values());
        }

        if (schema.type === 'array' || schema.items) {
            extractAllLeafFields(schema.items, results, parentKey, depth);
            return Array.from(results.values());
        }
    }

    if (Array.isArray(data)) {
        for (const item of data) {
            extractAllLeafFields(item, results, parentKey, depth);
        }
    } else if (typeof data === 'object') {
        for (const [key, val] of Object.entries(data as Record<string, unknown>)) {
            if (Array.isArray(val)) {
                if (val.length > 0 && typeof val[0] === 'object' && val[0] !== null) {
                    extractAllLeafFields(val[0], results, key, depth + 1);
                }
            } else if (typeof val === 'object' && val !== null) {
                extractAllLeafFields(val, results, parentKey ? `${parentKey}.${key}` : key, depth + 1);
            } else {
                const uniqueKey = parentKey ? `${parentKey}.${key}` : key;
                if (!results.has(uniqueKey)) {
                    results.set(uniqueKey, {
                        key,
                        fakerMethod: suggestFakerMethodForValue(key, val, undefined, parentKey),
                        parentKey: parentKey || undefined,
                        isArrayItem: parentKey !== '',
                        depth,
                    });
                }
            }
        }
    }

    return Array.from(results.values());
}

/**
 * Helper to parse array count from JSON Schema description or properties
 */
function parseSchemaArrayCount(schema: Record<string, unknown>, fallback = 48): number {
    if (typeof schema.description === 'string') {
        const match = schema.description.match(/Array of (\d+) items/i) || schema.description.match(/(\d+)\s*(?:items|rows|data)/i);
        if (match) return parseInt(match[1], 10);
    }
    if (typeof schema.maxItems === 'number') return schema.maxItems;
    if (typeof schema.minItems === 'number') return schema.minItems;
    return fallback;
}

/**
 * Recursively convert any JSON Schema or JSON structure into a formatted nested PHP Laravel Faker array,
 * using collect(range(1, N))->map(fn () => [ ... ])->all() for arrays.
 */
export function inferPhpFakerCode(
    value: unknown,
    indent = 0,
    fieldMap: Record<string, string> = {},
    arrayCounts: Record<string, number> = {}
): string {
    const pad = '    '.repeat(indent);
    const innerPad = '    '.repeat(indent + 1);

    if (value === null || value === undefined) return 'null';

    // 1. JSON Schema handling
    if (isJsonSchema(value)) {
        const schema = value as Record<string, unknown>;

        if (schema.type === 'object' || schema.properties) {
            const props = (schema.properties as Record<string, unknown>) || {};
            const entries = Object.entries(props);
            if (entries.length === 0) return '[]';

            const lines = entries.map(([k, propVal]) => {
                const p = (propVal as Record<string, unknown>) || {};

                if (p.type === 'array' || p.items) {
                    const count = arrayCounts[k] !== undefined ? arrayCounts[k] : parseSchemaArrayCount(p, 48);
                    const items = (p.items as Record<string, unknown>) || {};

                    if (items.type === 'object' || items.properties) {
                        const itemProps = (items.properties as Record<string, unknown>) || {};
                        const innerLines = Object.entries(itemProps).map(([ik, iv]) => {
                            const method = fieldMap[`${k}.${ik}`] || fieldMap[ik] || suggestFakerMethodForValue(ik, undefined, iv);
                            return `${innerPad}    '${ik}' => ${method},`;
                        });

                        return `${innerPad}'${k}' => collect(range(1, ${count}))->map(fn () => [\n${innerLines.join('\n')}\n${innerPad}])->all(),`;
                    }

                    return `${innerPad}'${k}' => collect(range(1, ${count}))->map(fn () => ${inferPhpFakerCode(items, indent + 2, fieldMap, arrayCounts)})->all(),`;
                }

                if (p.type === 'object' || p.properties) {
                    return `${innerPad}'${k}' => ${inferPhpFakerCode(p, indent + 1, fieldMap, arrayCounts)},`;
                }

                const method = fieldMap[k] || suggestFakerMethodForValue(k, undefined, p);
                return `${innerPad}'${k}' => ${method},`;
            });

            return `[\n${lines.join('\n')}\n${pad}]`;
        }

        if (schema.type === 'array' || schema.items) {
            const count = arrayCounts['__root__'] ?? arrayCounts['data'] ?? parseSchemaArrayCount(schema, 48);
            const items = (schema.items as Record<string, unknown>) || {};

            if (items.type === 'object' || items.properties) {
                const itemProps = (items.properties as Record<string, unknown>) || {};
                const innerLines = Object.entries(itemProps).map(([ik, iv]) => {
                    const method = fieldMap[`data.${ik}`] || fieldMap[ik] || suggestFakerMethodForValue(ik, undefined, iv);
                    return `${innerPad}'${ik}' => ${method},`;
                });

                return `collect(range(1, ${count}))->map(fn () => [\n${innerLines.join('\n')}\n${pad}])->all()`;
            }

            return `collect(range(1, ${count}))->map(fn () => ${inferPhpFakerCode(items, indent + 1, fieldMap, arrayCounts)})->all()`;
        }
    }

    // 2. Raw JSON Array handling
    if (Array.isArray(value)) {
        if (value.length === 0) return '[]';
        const first = value[0];
        if (typeof first === 'object' && first !== null) {
            const count = arrayCounts['__root__'] ?? arrayCounts['data'] ?? (value.length > 1 ? value.length : 48);
            const innerLines = Object.entries(first as Record<string, unknown>).map(([ik, iv]) => {
                const method = fieldMap[`data.${ik}`] || fieldMap[ik] || suggestFakerMethodForValue(ik, iv);
                return `${innerPad}'${ik}' => ${method},`;
            });
            return `collect(range(1, ${count}))->map(fn () => [\n${innerLines.join('\n')}\n${pad}])->all()`;
        }

        const lines = value.map((item) => `${innerPad}${inferPhpFakerCode(item, indent + 1, fieldMap, arrayCounts)},`);
        return `[\n${lines.join('\n')}\n${pad}]`;
    }

    // 3. Raw JSON Object handling
    if (typeof value === 'object') {
        const entries = Object.entries(value as Record<string, unknown>);
        if (entries.length === 0) return '[]';

        const lines = entries.map(([k, v]) => {
            if (Array.isArray(v)) {
                if (v.length > 0 && typeof v[0] === 'object' && v[0] !== null) {
                    const count = arrayCounts[k] !== undefined ? arrayCounts[k] : (v.length > 1 ? v.length : 48);
                    const innerLines = Object.entries(v[0] as Record<string, unknown>).map(([ik, iv]) => {
                        const method = fieldMap[`${k}.${ik}`] || fieldMap[ik] || suggestFakerMethodForValue(ik, iv);
                        return `${innerPad}    '${ik}' => ${method},`;
                    });
                    return `${innerPad}'${k}' => collect(range(1, ${count}))->map(fn () => [\n${innerLines.join('\n')}\n${innerPad}])->all(),`;
                }
                return `${innerPad}'${k}' => ${inferPhpFakerCode(v, indent + 1, fieldMap, arrayCounts)},`;
            }

            if (typeof v === 'object' && v !== null) {
                return `${innerPad}'${k}' => ${inferPhpFakerCode(v, indent + 1, fieldMap, arrayCounts)},`;
            }

            const method = fieldMap[k] || suggestFakerMethodForValue(k, v);
            return `${innerPad}'${k}' => ${method},`;
        });

        return `[\n${lines.join('\n')}\n${pad}]`;
    }

    return suggestFakerMethodForValue('', value);
}

/**
 * Recursively generate synthetic Mock response data from nested JSON structure or JSON Schema
 * evaluating faker expressions mapped in the field table.
 */
export function generateNestedMockFromJson(
    sampleStructure: unknown,
    fieldMap: Record<string, string> = {},
    itemIndex = 0,
    arrayCounts: Record<string, number> = {}
): unknown {
    if (sampleStructure === null || sampleStructure === undefined) return null;

    if (isJsonSchema(sampleStructure)) {
        const schema = sampleStructure as Record<string, unknown>;

        if (schema.type === 'object' || schema.properties) {
            const props = (schema.properties as Record<string, unknown>) || {};
            const result: Record<string, unknown> = {};
            for (const [k, pVal] of Object.entries(props)) {
                const p = (pVal as Record<string, unknown>) || {};
                if (p.type === 'array' || p.items) {
                    const items = (p.items as Record<string, unknown>) || {};
                    const count = arrayCounts[k] !== undefined ? arrayCounts[k] : Math.min(parseSchemaArrayCount(p, 1), 5);
                    const list: unknown[] = [];
                    for (let i = 0; i < count; i++) {
                        list.push(generateNestedMockFromJson(items, fieldMap, i, arrayCounts));
                    }
                    result[k] = list;
                } else if (p.type === 'object' || p.properties) {
                    result[k] = generateNestedMockFromJson(p, fieldMap, itemIndex, arrayCounts);
                } else {
                    const rule = fieldMap[k] || suggestFakerMethodForValue(k, undefined, p);
                    result[k] = evaluateFakerRule(rule, itemIndex);
                }
            }
            return result;
        }

        if (schema.type === 'array' || schema.items) {
            const items = (schema.items as Record<string, unknown>) || {};
            const count = arrayCounts['__root__'] ?? arrayCounts['data'] ?? Math.min(parseSchemaArrayCount(schema, 1), 5);
            const list: unknown[] = [];
            for (let i = 0; i < count; i++) {
                list.push(generateNestedMockFromJson(items, fieldMap, i, arrayCounts));
            }
            return list;
        }
    }

    if (Array.isArray(sampleStructure)) {
        if (sampleStructure.length === 0) return [];
        const template = sampleStructure[0];
        const count = arrayCounts['__root__'] ?? arrayCounts['data'] ?? Math.min(Math.max(sampleStructure.length, 1), 5);
        const result: unknown[] = [];
        for (let i = 0; i < count; i++) {
            result.push(generateNestedMockFromJson(template, fieldMap, i, arrayCounts));
        }
        return result;
    }

    if (typeof sampleStructure === 'object') {
        const obj = sampleStructure as Record<string, unknown>;
        const result: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(obj)) {
            if (Array.isArray(v)) {
                if (v.length > 0 && typeof v[0] === 'object' && v[0] !== null) {
                    const count = arrayCounts[k] !== undefined ? arrayCounts[k] : Math.min(Math.max(v.length, 1), 5);
                    const list: unknown[] = [];
                    for (let i = 0; i < count; i++) {
                        list.push(generateNestedMockFromJson(v[0], fieldMap, i, arrayCounts));
                    }
                    result[k] = list;
                } else {
                    result[k] = generateNestedMockFromJson(v, fieldMap, itemIndex, arrayCounts);
                }
            } else if (typeof v === 'object' && v !== null) {
                result[k] = generateNestedMockFromJson(v, fieldMap, itemIndex, arrayCounts);
            } else {
                const rule = fieldMap[k] || suggestFakerMethodForValue(k, v);
                if (rule === "'S1'" || rule === '"S1"') {
                    result[k] = 'S1';
                } else {
                    result[k] = evaluateFakerRule(rule, itemIndex);
                }
            }
        }
        return result;
    }

    return evaluateFakerRule(suggestFakerMethodForValue('', sampleStructure), itemIndex);
}

/**
 * Extract nested field rules from a sample response (e.g. root object, array, or .data array)
 */
export function extractFieldsFromSample(
    data: unknown,
    arrayCounts: Record<string, number> = {}
): {
    fields: FakerFieldRule[];
    isArray: boolean;
    arrayCount: number;
    nestedPhpCode: string;
} {
    const fields = extractAllLeafFields(data);
    const isArray = Array.isArray(data) || (isJsonSchema(data) && (data as any).type === 'array');
    const arrayCount = isArray ? (isJsonSchema(data) ? parseSchemaArrayCount(data as any, 48) : Math.min(Math.max((data as any[]).length, 1), 10)) : 3;
    const fieldMap: Record<string, string> = {};
    for (const f of fields) {
        fieldMap[f.key] = f.fakerMethod;
    }
    const nestedPhpCode = inferPhpFakerCode(data, 0, fieldMap, arrayCounts);

    return {
        fields: fields.length > 0 ? fields : [
            { key: 'name', fakerMethod: 'fake()->name()' },
            { key: 'email', fakerMethod: 'fake()->unique()->safeEmail()' },
        ],
        isArray,
        arrayCount,
        nestedPhpCode,
    };
}




