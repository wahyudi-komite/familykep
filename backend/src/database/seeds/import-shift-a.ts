import 'dotenv/config';
import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { isAdultAgeRange } from '../../attendance/portion-calculator.js';
import { BatchEntity } from '../../batches/entities/batch.entity.js';
import { RoleEntity } from '../../roles/entities/role.entity.js';
import { UserChildEntity } from '../../users/entities/user-child.entity.js';
import { UserEntity } from '../../users/entities/user.entity.js';
import dataSource from '../data-source.js';

interface ShiftARow {
  username: string;
  name: string;
  wa: string;
  familyStatus: string;
  declaredChildrenCount: number;
  transportMode: string;
  children: Array<{ name: string; ageRange: string }>;
}

const SHIFT_A_ROWS: ShiftARow[] = [
  {
    username: '15090',
    name: 'Anggun Wicaksono',
    wa: '08567817520',
    familyStatus: 'K01 - Menikah anak 1',
    declaredChildrenCount: 1,
    transportMode: 'Mobil pribadi',
    children: [{ name: 'Habiib Hasan Al Amiin', ageRange: '11 - 15 Tahun' }],
  },
  {
    username: '24144',
    name: 'Rino pamungkas',
    wa: '085285044433',
    familyStatus: 'K01 - Menikah anak 1',
    declaredChildrenCount: 1,
    transportMode: 'Mobil pribadi',
    children: [{ name: 'Magenta Ammar Nayottama', ageRange: '6 - 10 Tahun' }],
  },
  {
    username: '15528',
    name: 'Hardi winoto',
    wa: '081312121201',
    familyStatus: 'K03 - Menikah anak 3',
    declaredChildrenCount: 3,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Fahrie Nur Ardhie', ageRange: 'Lebih Dari 15 Tahun' },
      { name: 'Azkiya Hasanah Khoirunnisa', ageRange: 'Lebih Dari 15 Tahun' },
      { name: 'Anak 3', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '44800',
    name: 'RIJAL FAJRI',
    wa: '087804351235',
    familyStatus: 'K01 - Menikah anak 1',
    declaredChildrenCount: 1,
    transportMode: 'Sepeda Motor',
    children: [{ name: 'Anak 1', ageRange: '1 - 5 Tahun' }],
  },
  {
    username: '37912',
    name: 'Yose prediperdiansyah',
    wa: '085216308874',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Kaysha nadin havika', ageRange: '6 - 10 Tahun' },
      { name: 'Anak 2', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '42317',
    name: 'Deky Nugraja',
    wa: '085883795281',
    familyStatus: 'K01 - Menikah anak 1',
    declaredChildrenCount: 1,
    transportMode: 'Mobil pribadi',
    children: [{ name: 'Anak 1', ageRange: '1 - 5 Tahun' }],
  },
  {
    username: '2769',
    name: 'Abdul Gofur',
    wa: '081211604448',
    familyStatus: 'T01 - Single anak 1',
    declaredChildrenCount: 1,
    transportMode: 'Mobil pribadi',
    children: [{ name: 'Haykal Arie', ageRange: 'Lebih Dari 15 Tahun' }],
  },
  {
    username: '24022',
    name: 'Muhammad Ridwan',
    wa: '081295368223',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Hafizh Alvar Rindra', ageRange: '11 - 15 Tahun' },
      { name: 'Chayra Alyssa Rindra', ageRange: '11 - 15 Tahun' },
    ],
  },
  {
    username: '36298',
    name: 'dede mulyadi',
    wa: '082110297849',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Aimar Zio Dalimo', ageRange: '6 - 10 Tahun' },
      { name: 'Anak 2', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '23584',
    name: 'Wawan setiawan',
    wa: '081382299513',
    familyStatus: 'K03 - Menikah anak 3',
    declaredChildrenCount: 3,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Alvian Nizam Adliawan', ageRange: '11 - 15 Tahun' },
      { name: 'Azriel Raffasya Adliawan', ageRange: '6 - 10 Tahun' },
      { name: 'Aleyya Zea Azzahra', ageRange: '6 - 10 Tahun' },
    ],
  },
  {
    username: '42652',
    name: 'Muhamad toat',
    wa: '081906809092',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Muhamad hafizh sakha', ageRange: '11 - 15 Tahun' },
      { name: 'Senja kalih hamizyan', ageRange: '6 - 10 Tahun' },
    ],
  },
  {
    username: '36492',
    name: 'Aan budilaksono',
    wa: '089691443738',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Aisyila husna', ageRange: '1 - 5 Tahun' },
      { name: 'Anak 2', ageRange: '6 - 10 Tahun' },
    ],
  },
  {
    username: '40447',
    name: 'Empud M',
    wa: '085810774755',
    familyStatus: 'K03 - Menikah anak 3',
    declaredChildrenCount: 3,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Fathimatuzzahra', ageRange: '6 - 10 Tahun' },
      { name: 'Anak 2', ageRange: '1 - 5 Tahun' },
      { name: 'Anak 3', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '15101',
    name: 'Sayidin',
    wa: '081282895383',
    familyStatus: 'K03 - Menikah anak 3',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Nur hana syafakillah', ageRange: '6 - 10 Tahun' },
      { name: 'Anak 2', ageRange: 'Lebih Dari 15 Tahun' },
    ],
  },
  {
    username: '39826',
    name: 'aji febrianto',
    wa: '087804456636',
    familyStatus: 'K01 - Menikah anak 1',
    declaredChildrenCount: 1,
    transportMode: 'Sepeda Motor',
    children: [{ name: 'isco mauza rahardian', ageRange: '6 - 10 Tahun' }],
  },
  {
    username: '43192',
    name: 'Ahmad Rosidi',
    wa: '085740440811',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Harun Ar Rasyid', ageRange: '6 - 10 Tahun' },
      { name: 'Anak 2', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '30237',
    name: 'TEGUH HIDAYAT',
    wa: '081210240658',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Fatharian akmal hidayat', ageRange: '6 - 10 Tahun' },
      { name: 'Anak 2', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '13083',
    name: 'Abdul Rahman',
    wa: '081384762665',
    familyStatus: 'K03 - Menikah anak 3',
    declaredChildrenCount: 3,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Qanita alfiah', ageRange: '6 - 10 Tahun' },
      { name: 'Dhafin alkhalifi', ageRange: '11 - 15 Tahun' },
      { name: 'Zayn khaled', ageRange: 'Lebih Dari 15 Tahun' },
    ],
  },
  {
    username: '25611',
    name: 'Haryono',
    wa: '082299118746',
    familyStatus: 'K04 - Menikah anak 4',
    declaredChildrenCount: 4,
    transportMode: 'Mobil pribadi',
    children: [
      { name: "Faa'iz Rizqi H", ageRange: '1 - 5 Tahun' },
      { name: 'Cahya Ramadhania H', ageRange: '6 - 10 Tahun' },
      { name: 'Fadhillah Febrian H', ageRange: '11 - 15 Tahun' },
      { name: 'Anak 4', ageRange: 'Lebih Dari 15 Tahun' },
    ],
  },
  {
    username: '39701',
    name: 'ibnu abas dianto',
    wa: '085779772281',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Anak 1', ageRange: '1 - 5 Tahun' },
      { name: 'Anak 2', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '37558',
    name: 'Chandra Nugraha',
    wa: '085695009264',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Muhammad Hyuga Al Biandra', ageRange: '6 - 10 Tahun' },
      { name: 'Anak 2', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '13378',
    name: 'Asep Setiawan',
    wa: '082299878117',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Adelia Putri Komalasari', ageRange: 'Lebih Dari 15 Tahun' },
      { name: 'Muhammad Zaidan Raqilla', ageRange: '11 - 15 Tahun' },
    ],
  },
  {
    username: '23421',
    name: 'Warsito',
    wa: '089672790674',
    familyStatus: 'K03 - Menikah anak 3',
    declaredChildrenCount: 3,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Nawaf syihabbudin yafiq', ageRange: '11 - 15 Tahun' },
      { name: 'Shakila Azzahra Khairina sidqia', ageRange: '6 - 10 Tahun' },
      { name: 'Muhammad asy-syabi rasydan izzulhaq', ageRange: '6 - 10 Tahun' },
    ],
  },
  {
    username: '15540',
    name: 'Yaya Sunarya',
    wa: '089656270235',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Alevka Nabhan Pradipta', ageRange: '1 - 5 Tahun' },
      { name: 'Gendhis Azzahra Pramudita', ageRange: '11 - 15 Tahun' },
    ],
  },
  {
    username: '43739',
    name: 'Ahmad baehaqi',
    wa: '081210305199',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Misha Naura Alfiani', ageRange: '6 - 10 Tahun' },
      { name: 'Reyndra Arsya Alfarizqi', ageRange: '6 - 10 Tahun' },
    ],
  },
  {
    username: '21162',
    name: 'Eko Yulianto',
    wa: '085591707939',
    familyStatus: 'K04 - Menikah anak 4',
    declaredChildrenCount: 4,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Keyla Anastasia Putri', ageRange: '11 - 15 Tahun' },
      { name: 'Rama nur Daffa putra', ageRange: '11 - 15 Tahun' },
      { name: 'Abil Keanu Nurdiansyah putra', ageRange: '6 - 10 Tahun' },
      { name: 'Anak 4', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '43367',
    name: 'Desi ismiyati',
    wa: '082120364925',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Gavin shakeel athallah', ageRange: '1 - 5 Tahun' },
      { name: 'Anak 2', ageRange: '6 - 10 Tahun' },
    ],
  },
  {
    username: '44784',
    name: 'Bagus Subekti',
    wa: '082214546313',
    familyStatus: 'K02 - Menikah anak 2',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Aleena Rayya Putri', ageRange: '1 - 5 Tahun' },
      { name: 'Anak 2', ageRange: '6 - 10 Tahun' },
    ],
  },
  {
    username: '23132',
    name: 'Rahmat Arif Nugroho',
    wa: '08996264868',
    familyStatus: 'K03 - Menikah anak 3',
    declaredChildrenCount: 3,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Muhammad Zayd Razan Nugroho', ageRange: '6 - 10 Tahun' },
      { name: 'Ahmad Muzammil Razzaq Nugroho', ageRange: '6 - 10 Tahun' },
      { name: 'Anak 3', ageRange: '1 - 5 Tahun' },
    ],
  },
  {
    username: '9908',
    name: 'Edi Martono',
    wa: '081211069151',
    familyStatus: 'K03 - Menikah anak 3',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Ninditha Novalena N', ageRange: '11 - 15 Tahun' },
      { name: 'Daffa Ibnu Hafiz', ageRange: '11 - 15 Tahun' },
    ],
  },
  {
    username: '41688',
    name: 'Riski Riyanto',
    wa: '087779281004',
    familyStatus: 'K01 - Menikah anak 1',
    declaredChildrenCount: 1,
    transportMode: 'Sepeda Motor',
    children: [{ name: 'Melody Ayudisa Riyanti', ageRange: '6 - 10 Tahun' }],
  },
  {
    username: '24405',
    name: 'Rodianto',
    wa: '081296572548',
    familyStatus: 'K05 - Menikah anak 5',
    declaredChildrenCount: 3,
    transportMode: 'Sepeda Motor',
    children: [
      { name: 'Zainab', ageRange: '11 - 15 Tahun' },
      { name: 'Zakaria', ageRange: '6 - 10 Tahun' },
      { name: 'Sarah', ageRange: '6 - 10 Tahun' },
    ],
  },
  {
    username: '41582',
    name: 'Nurdin',
    wa: '081282373920',
    familyStatus: 'K03 - Menikah anak 3',
    declaredChildrenCount: 2,
    transportMode: 'Mobil pribadi',
    children: [
      { name: 'Muhammad Rajendra Alfaronizam', ageRange: '1 - 5 Tahun' },
      { name: 'Anak 2', ageRange: '6 - 10 Tahun' },
    ],
  },
];

async function run() {
  await dataSource.initialize();
  try {
    const usersRepo = dataSource.getRepository(UserEntity);
    const childrenRepo = dataSource.getRepository(UserChildEntity);
    const rolesRepo = dataSource.getRepository(RoleEntity);
    const batchesRepo = dataSource.getRepository(BatchEntity);

    const role = await rolesRepo.findOne({ where: { name: 'participant' } });
    if (!role) throw new Error('Role participant not found');

    const batchA = await batchesRepo.findOne({ where: { code: 'BATCH-02-A' } });
    const batchId = batchA?.id ?? null;

    let created = 0;
    let updated = 0;
    let childrenTotal = 0;

    for (const row of SHIFT_A_ROWS) {
      let user = await usersRepo.findOne({ where: { username: row.username } });
      if (!user) {
        const salt = randomBytes(16).toString('hex');
        const hash = await bcrypt.hash(`${salt}FamilyKEP`, 12);
        user = usersRepo.create({
          username: row.username,
          name: row.name,
          wa: row.wa,
          familyStatus: row.familyStatus,
          qrToken: randomUUID(),
          transportMode: row.transportMode,
          declaredChildrenCount: row.declaredChildrenCount,
          password: hash,
          salt,
          role,
          batchId,
          isActive: true,
          cpasswd: 0,
        });
        user = await usersRepo.save(user);
        created += 1;
      } else {
        user.name = row.name;
        user.wa = row.wa;
        user.familyStatus = row.familyStatus;
        if (!user.qrToken) user.qrToken = randomUUID();
        user.transportMode = row.transportMode;
        user.declaredChildrenCount = row.declaredChildrenCount;
        if (batchId && !user.batchId) user.batchId = batchId;
        user = await usersRepo.save(user);
        updated += 1;
      }

      await childrenRepo.delete({ userId: user.id });
      const childEntities = row.children.map((c, idx) =>
        childrenRepo.create({
          userId: user.id,
          childOrder: idx + 1,
          name: c.name,
          ageRange: c.ageRange,
          isAdultPortion: isAdultAgeRange(c.ageRange),
        }),
      );
      await childrenRepo.save(childEntities);
      childrenTotal += childEntities.length;
    }

    console.log(
      `Shift A import complete: ${SHIFT_A_ROWS.length} users (created=${created}, updated=${updated}), ${childrenTotal} children synced (batchId=${batchId}).`,
    );
  } finally {
    await dataSource.destroy();
  }
}

void run();
