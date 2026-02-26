import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const ExpenseSchema = new mongoose.Schema({
    group: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: Date, default: Date.now }
});

const GroupSchema = new mongoose.Schema({
    name: { type: String, required: true }
});

const Expense = mongoose.model('Expense', ExpenseSchema);
const Group = mongoose.model('Group', GroupSchema);

async function checkBalances() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('--- RECENT EXPENSES (ALL GROUPS) ---');
        const recentExpenses = await Expense.find().sort({ date: -1 }).limit(10);
        recentExpenses.forEach(e => {
            console.log(`[${e.date.toISOString()}] Group: ${e.group} | ${e.description}: ₹${e.amount}`);
        });

        console.log('\n--- GROUP TOTALS ---');
        const groups = await Group.find();
        for (const group of groups) {
            const expenses = await Expense.find({ group: group._id });
            const total = expenses.reduce((sum, e) => sum + e.amount, 0);
            console.log(`${group.name} (${group._id}): count=${expenses.length}, total=₹${total}`);
        }

        await mongoose.disconnect();
    } catch (err) {
        console.error(err);
    }
}

checkBalances();
