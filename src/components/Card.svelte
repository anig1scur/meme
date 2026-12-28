<script>
  export let name;
  export let year;
  export let image;
</script>

<div class="mb-4">
  <img
    class="w-full grayscale object-contain rounded"
    loading="lazy"
    src={`${import.meta.env.BASE_URL}top/images/${image}`}
    alt={name}
  />
  <div class="flex gap-4 py-2 items-baseline justify-between font-routedgothic text-[#36312F]">
    <div class="text-xl sm:text-2xl leading-tight">{name}</div>
    <div>{year}</div>
  </div>
</div>
